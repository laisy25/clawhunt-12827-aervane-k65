import * as THREE from 'three';
import type { KeyDef } from './types';
import { LEGEND_COLUMNS, LEGEND_ROWS, legendCells } from './layout';

export type LegendKey = Pick<KeyDef, 'id' | 'label'>;

export interface LegendCell {
  col: number;
  row: number;
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}

export interface LegendAtlas {
  texture: THREE.CanvasTexture;
  cells: Map<string, LegendCell>;
  canvasWidth: number;
  canvasHeight: number;
}

const CELL = 256;

/**
 * One 2048×2304 atlas for all 68 legends. The white text is an alpha mask; the
 * material tints it. Never generated per frame and never loaded from network.
 */
export function createLegendAtlas(keys: LegendKey[], anisotropy: number): LegendAtlas {
  const canvas = document.createElement('canvas');
  canvas.width = LEGEND_COLUMNS * CELL;
  canvas.height = LEGEND_ROWS * CELL;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is unavailable; cannot build the legend atlas');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.97)';

  const cells = legendCells(keys);
  for (const key of keys) {
    if (!key.label) continue;
    const cell = cells.get(key.id);
    if (!cell) continue;
    const cx = cell.col * CELL + CELL / 2;
    const cy = cell.row * CELL + CELL / 2 + 2;

    let size = 104;
    const maxWidth = CELL - 42;
    while (size > 34) {
      ctx.font = `700 ${size}px "Helvetica Neue", Arial, "Microsoft YaHei", sans-serif`;
      if (ctx.measureText(key.label).width <= maxWidth) break;
      size -= 3;
    }
    ctx.font = `700 ${size}px "Helvetica Neue", Arial, "Microsoft YaHei", sans-serif`;
    ctx.fillText(key.label, cx, cy);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  return {
    texture,
    cells,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
  };
}
