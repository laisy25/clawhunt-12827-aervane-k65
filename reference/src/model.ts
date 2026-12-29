import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type {
  Colorway,
  Hotspot,
  HotspotPart,
  LayerId,
  Layers,
  Layout,
  Product,
  Switch,
} from './types';
import { positionKeys, type PositionedKey } from './layout';
import { createLegendAtlas } from './legend';

export interface KeyboardOptions {
  product: Product;
  layout: Layout;
  layers: Layers;
  anisotropy: number;
}

interface KeyRange {
  start: number;
  count: number;
  type: 'alpha' | 'mod' | 'accent';
}

const LAYER_IDS: LayerId[] = ['bottom', 'pcb', 'plate', 'gasket', 'switches', 'case', 'keycaps'];

const PART_TO_LAYER: Record<HotspotPart, LayerId> = {
  case: 'case',
  gasket: 'gasket',
  switch: 'switches',
  keycap: 'keycaps',
};

function roundedRect(target: THREE.Path, width: number, height: number, radius: number): void {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  target.moveTo(x + r, y);
  target.lineTo(x + width - r, y);
  target.absarc(x + width - r, y + r, r, -Math.PI / 2, 0, false);
  target.lineTo(x + width, y + height - r);
  target.absarc(x + width - r, y + height - r, r, 0, Math.PI / 2, false);
  target.lineTo(x + r, y + height);
  target.absarc(x + r, y + height - r, r, Math.PI / 2, Math.PI, false);
  target.lineTo(x, y + r);
  target.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  target.closePath();
}

function frameGeometry(
  outerW: number,
  outerH: number,
  outerR: number,
  innerW: number,
  innerH: number,
  innerR: number,
  depth: number,
  baseY: number,
  bevel: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  roundedRect(shape, outerW, outerH, outerR);
  const hole = new THREE.Path();
  roundedRect(hole, innerW, innerH, innerR);
  shape.holes.push(hole);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    curveSegments: 18,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, baseY, 0);
  return geometry;
}

function keyColorHex(colorway: Colorway, type: 'alpha' | 'mod' | 'accent'): string {
  if (type === 'accent') return colorway.accent;
  if (type === 'mod') return colorway.modifier;
  return colorway.keycap;
}

function makeTextTexture(text: string, width: number, height: number, fontSize: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is unavailable; cannot build the badge texture');
  ctx.clearRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f0e8d8';
  let size = fontSize;
  while (size > 18) {
    ctx.font = `600 ${size}px "Helvetica Neue", Arial, sans-serif`;
    if (ctx.measureText(text).width <= width - 28) break;
    size -= 2;
  }
  ctx.fillText(text, width / 2, height / 2 + 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createPcbTexture(keys: PositionedKey[]): THREE.CanvasTexture {
  const width = 1024;
  const height = 320;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is unavailable; cannot build the PCB texture');

  ctx.fillStyle = '#0f2119';
  ctx.fillRect(0, 0, width, height);

  // faint copper pours / traces
  ctx.strokeStyle = '#214534';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 90, height);
    ctx.stroke();
  }

  const mapX = (cx: number) => ((cx + 8.025) / 16.05) * width;
  const mapY = (cz: number) => ((cz + 2.525) / 5.05) * height;

  // row buses
  ctx.strokeStyle = '#2b5742';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row += 1) {
    const rowKeys = keys.filter((key) => key.row === row);
    if (rowKeys.length < 2) continue;
    const y = mapY(rowKeys[0].cz) + 13;
    ctx.beginPath();
    ctx.moveTo(mapX(rowKeys[0].cx), y);
    ctx.lineTo(mapX(rowKeys[rowKeys.length - 1].cx), y);
    ctx.stroke();
  }

  for (const key of keys) {
    const x = mapX(key.cx);
    const y = mapY(key.cz);
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#c5a15a';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#0d1b14';
    ctx.fill();
    ctx.strokeStyle = '#d7b46c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  // silkscreen
  ctx.fillStyle = 'rgba(230, 222, 202, 0.72)';
  ctx.font = '600 13px ui-monospace, Consolas, monospace';
  ctx.fillText('AERVANE K65 / REV.A', 20, 24);
  ctx.font = '500 10px ui-monospace, Consolas, monospace';
  ctx.fillText('68-KEY  ·  HOTSWAP 5-PIN  ·  NORTH-FACING', 20, 41);
  ctx.fillText('AERVANE 2026', width - 130, height - 16);

  // mounting holes
  for (const [hx, hy] of [
    [22, 50],
    [width - 22, 50],
    [22, height - 24],
    [width - 22, height - 24],
  ]) {
    ctx.beginPath();
    ctx.arc(hx, hy, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#080d0a';
    ctx.fill();
    ctx.strokeStyle = '#b7924e';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export class KeyboardModel {
  readonly root = new THREE.Group();
  readonly anchors = new Map<string, THREE.Object3D>();
  readonly layerGroups: Record<LayerId, THREE.Group>;
  readonly keycapCount: number;
  legendCount!: number;

  private readonly offsets: Record<LayerId, number>;
  private readonly caseMaterial: THREE.MeshStandardMaterial;
  private readonly keycapMaterial: THREE.MeshPhysicalMaterial;
  private readonly gasketMaterial: THREE.MeshStandardMaterial;
  private readonly plateMaterial: THREE.MeshStandardMaterial;
  private readonly pcbMaterial: THREE.MeshStandardMaterial;
  private readonly switchHousingMaterial: THREE.MeshStandardMaterial;
  private readonly stemMaterial: THREE.MeshStandardMaterial;
  private readonly legendMaterial: THREE.MeshStandardMaterial;
  private readonly keycapRanges: KeyRange[] = [];
  private keycapColors!: THREE.BufferAttribute;
  private readonly hotspots: Hotspot[];
  private colorway: Colorway;

  constructor(options: KeyboardOptions) {
    const { product, layout, layers, anisotropy } = options;
    this.hotspots = product.hotspots;
    this.keycapCount = layout.keys.length;
    this.colorway = product.colorways[0];
    this.offsets = Object.fromEntries(layers.layers.map((layer) => [layer.id, layer.offset])) as Record<
      LayerId,
      number
    >;

    const initialColorway = product.colorways[0];
    const initialSwitch = product.switches[0];

    this.caseMaterial = new THREE.MeshStandardMaterial({
      color: initialColorway.case,
      metalness: 0.84,
      roughness: 0.33,
      envMapIntensity: 1.05,
    });
    this.keycapMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      metalness: 0,
      roughness: 0.7,
      clearcoat: 0.14,
      clearcoatRoughness: 0.58,
      envMapIntensity: 0.36,
    });
    this.gasketMaterial = new THREE.MeshStandardMaterial({
      color: 0xcb6b3d,
      metalness: 0,
      roughness: 0.9,
      envMapIntensity: 0.3,
    });
    this.plateMaterial = new THREE.MeshStandardMaterial({
      color: 0x7e8288,
      metalness: 0.88,
      roughness: 0.36,
      envMapIntensity: 0.95,
    });
    this.pcbMaterial = new THREE.MeshStandardMaterial({
      color: 0x12281e,
      metalness: 0.08,
      roughness: 0.7,
      envMapIntensity: 0.35,
    });
    this.switchHousingMaterial = new THREE.MeshStandardMaterial({
      color: 0xd7d2c5,
      metalness: 0.04,
      roughness: 0.56,
      envMapIntensity: 0.35,
    });
    this.stemMaterial = new THREE.MeshStandardMaterial({
      color: initialSwitch.color,
      metalness: 0,
      roughness: 0.46,
      envMapIntensity: 0.3,
    });
    this.legendMaterial = new THREE.MeshStandardMaterial({
      color: 0xf0e9da,
      map: null,
      metalness: 0,
      roughness: 0.8,
      side: THREE.DoubleSide,
      alphaTest: 0.35,
      transparent: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    const keys = positionKeys(layout);
    this.layerGroups = Object.fromEntries(LAYER_IDS.map((id) => [id, new THREE.Group()])) as Record<
      LayerId,
      THREE.Group
    >;
    for (const id of LAYER_IDS) {
      this.layerGroups[id].name = id;
      this.root.add(this.layerGroups[id]);
    }

    this.buildBottom();
    this.buildPcb(keys, anisotropy);
    this.buildPlate();
    this.buildGasket();
    this.buildSwitches(keys);
    this.buildCase();
    this.buildKeycaps(keys, anisotropy);
    this.buildHotspots();
    this.setExplode(0);
  }

  private buildBottom(): void {
    const geometry = new RoundedBoxGeometry(16.8, 0.42, 5.8, 6, 0.18);
    geometry.translate(0, 0.21, 0);
    const mesh = new THREE.Mesh(geometry, this.caseMaterial);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.layerGroups.bottom.add(mesh);

    const badgeTexture = makeTextTexture('A E R V A N E', 512, 128, 52);
    const badgeMaterial = new THREE.MeshStandardMaterial({
      map: badgeTexture,
      color: 0xf0e8d8,
      metalness: 0.2,
      roughness: 0.5,
      transparent: false,
      alphaTest: 0.35,
    });
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), badgeMaterial);
    badge.position.set(0, 0.21, 2.902);
    this.layerGroups.bottom.add(badge);

    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0xe2683c }),
    );
    led.position.set(1.55, 0.21, 2.906);
    this.layerGroups.bottom.add(led);
  }

  private buildPcb(keys: PositionedKey[], anisotropy: number): void {
    const board = new THREE.Mesh(new THREE.BoxGeometry(16.05, 0.05, 5.05), this.pcbMaterial);
    board.position.y = 0.48;
    board.receiveShadow = true;
    this.layerGroups.pcb.add(board);

    const texture = createPcbTexture(keys);
    texture.anisotropy = anisotropy;
    const topMaterial = new THREE.MeshStandardMaterial({
      map: texture,
      metalness: 0.1,
      roughness: 0.62,
      envMapIntensity: 0.4,
    });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(16.05, 5.05), topMaterial);
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.506;
    top.receiveShadow = true;
    this.layerGroups.pcb.add(top);
  }

  private buildPlate(): void {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(16.1, 0.06, 5.1), this.plateMaterial);
    plate.position.y = 0.55;
    plate.castShadow = true;
    plate.receiveShadow = true;
    this.layerGroups.plate.add(plate);
  }

  private buildGasket(): void {
    const geometry = frameGeometry(16.3, 5.3, 0.4, 15.95, 4.95, 0.28, 0.08, 0.6, 0.012);
    const mesh = new THREE.Mesh(geometry, this.gasketMaterial);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.layerGroups.gasket.add(mesh);
  }

  private buildSwitches(keys: PositionedKey[]): void {
    const housingGeometries: THREE.BufferGeometry[] = [];
    const stemGeometries: THREE.BufferGeometry[] = [];
    for (const key of keys) {
      const housing = new RoundedBoxGeometry(0.36, 0.26, 0.36, 2, 0.05);
      housing.translate(key.cx, 0.7, key.cz);
      housingGeometries.push(housing);
      const stem = new RoundedBoxGeometry(0.11, 0.16, 0.11, 2, 0.02);
      stem.translate(key.cx, 0.88, key.cz);
      stemGeometries.push(stem);
    }
    const housingGeometry = mergeGeometries(housingGeometries, false);
    const stemGeometry = mergeGeometries(stemGeometries, false);
    for (const geometry of housingGeometries) geometry.dispose();
    for (const geometry of stemGeometries) geometry.dispose();
    if (!housingGeometry || !stemGeometry) throw new Error('failed to merge switch geometry');

    const housingMesh = new THREE.Mesh(housingGeometry, this.switchHousingMaterial);
    housingMesh.castShadow = true;
    housingMesh.receiveShadow = true;
    const stemMesh = new THREE.Mesh(stemGeometry, this.stemMaterial);
    stemMesh.castShadow = true;
    this.layerGroups.switches.add(housingMesh, stemMesh);
  }

  private buildCase(): void {
    const geometry = frameGeometry(16.8, 5.8, 0.55, 16.06, 5.06, 0.3, 0.38, 0.45, 0.035);
    const mesh = new THREE.Mesh(geometry, this.caseMaterial);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.layerGroups.case.add(mesh);
  }

  private buildKeycaps(keys: PositionedKey[], anisotropy: number): void {
    const geometries: THREE.BufferGeometry[] = [];
    const ranges: KeyRange[] = [];
    let cursor = 0;

    for (const key of keys) {
      const geometry = new RoundedBoxGeometry(key.width, 0.52, key.depth, 4, 0.12);
      const position = geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < position.count; i += 1) {
        const y = position.getY(i);
        const t = (y + 0.26) / 0.52;
        const scale = 1 - 0.06 * t;
        position.setX(i, position.getX(i) * scale);
        position.setZ(i, position.getZ(i) * scale);
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();

      const count = position.count;
      const colors = new Float32Array(count * 3);
      const color = new THREE.Color(keyColorHex(this.colorway, key.type));
      for (let i = 0; i < count; i += 1) {
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
      }
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geometry.translate(key.cx, 1.11, key.cz);
      geometries.push(geometry);
      ranges.push({ start: cursor, count, type: key.type });
      cursor += count;
    }

    const merged = mergeGeometries(geometries, false);
    for (const geometry of geometries) geometry.dispose();
    if (!merged) throw new Error('failed to merge keycap geometry');
    this.keycapRanges.push(...ranges);
    const colors = merged.getAttribute('color') as THREE.BufferAttribute;
    this.keycapColors = colors;

    const mesh = new THREE.Mesh(merged, this.keycapMaterial);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'keycaps';
    this.layerGroups.keycaps.add(mesh);

    // Legend quads: one merged draw call, UVs index a single atlas.
    const atlas = createLegendAtlas(
      keys.map((key) => ({ id: key.id, label: key.label })),
      anisotropy,
    );
    this.legendMaterial.map = atlas.texture;
    this.legendMaterial.needsUpdate = true;

    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const y = 1.11 + 0.26 + 0.003;
    const half = 0.25;
    let quad = 0;
    for (const key of keys) {
      if (!key.label) continue;
      const cell = atlas.cells.get(key.id);
      if (!cell) continue;
      const base = quad * 4;
      positions.push(
        key.cx - half,
        y,
        key.cz - half,
        key.cx + half,
        y,
        key.cz - half,
        key.cx + half,
        y,
        key.cz + half,
        key.cx - half,
        y,
        key.cz + half,
      );
      normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
      uvs.push(cell.u0, cell.v1, cell.u1, cell.v1, cell.u1, cell.v0, cell.u0, cell.v0);
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      quad += 1;
    }
    const legendGeometry = new THREE.BufferGeometry();
    legendGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    legendGeometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    legendGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    legendGeometry.setIndex(indices);
    this.legendCount = quad;

    const legendMesh = new THREE.Mesh(legendGeometry, this.legendMaterial);
    legendMesh.name = 'legends';
    legendMesh.renderOrder = 2;
    this.layerGroups.keycaps.add(legendMesh);
  }

  private buildHotspots(): void {
    for (const hotspot of this.hotspots) {
      const anchor = new THREE.Object3D();
      anchor.name = `anchor:${hotspot.id}`;
      anchor.position.set(...hotspot.anchor);
      const layer = PART_TO_LAYER[hotspot.part];
      this.layerGroups[layer].add(anchor);
      this.anchors.set(hotspot.id, anchor);
    }
  }

  setColorway(colorway: Colorway): void {
    this.colorway = colorway;
    this.caseMaterial.color.set(colorway.case);
    const color = new THREE.Color();
    for (const range of this.keycapRanges) {
      color.set(keyColorHex(colorway, range.type));
      for (let i = range.start; i < range.start + range.count; i += 1) {
        this.keycapColors.setXYZ(i, color.r, color.g, color.b);
      }
    }
    this.keycapColors.needsUpdate = true;
  }

  setSwitch(switchDef: Switch): void {
    this.stemMaterial.color.set(switchDef.color);
  }

  setHotspot(hotspot: Hotspot | null): void {
    const active = hotspot;
    const targets: Array<[HotspotPart, THREE.MeshStandardMaterial[]]> = [
      ['case', [this.caseMaterial]],
      ['gasket', [this.gasketMaterial]],
      ['switch', [this.switchHousingMaterial, this.stemMaterial]],
      ['keycap', [this.keycapMaterial]],
    ];
    for (const [part, materials] of targets) {
      const on = active !== null && active.part === part;
      for (const material of materials) {
        if (on) {
          material.emissive.set(0xe2683c);
          material.emissiveIntensity = 0.16;
        } else {
          material.emissive.set(0x000000);
          material.emissiveIntensity = 0;
        }
      }
    }
  }

  setExplode(t: number): void {
    const clamped = Math.max(0, Math.min(1, t));
    for (const id of LAYER_IDS) {
      this.layerGroups[id].position.y = this.offsets[id] * clamped;
    }
  }

  getPalette(): { case: string; keycap: string; modifier: string; accent: string; stem: string } {
    return {
      case: `#${this.caseMaterial.color.getHexString()}`,
      keycap: this.colorway.keycap,
      modifier: this.colorway.modifier,
      accent: this.colorway.accent,
      stem: `#${this.stemMaterial.color.getHexString()}`,
    };
  }

  getLayerY(): Record<LayerId, number> {
    return Object.fromEntries(LAYER_IDS.map((id) => [id, this.layerGroups[id].position.y])) as Record<
      LayerId,
      number
    >;
  }

  dispose(): void {
    const materials = new Set<THREE.Material>();
    this.root.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        const material = object.material;
        if (Array.isArray(material)) material.forEach((item) => materials.add(item));
        else materials.add(material);
      }
    });
    for (const material of materials) {
      const map = (material as THREE.MeshStandardMaterial).map;
      map?.dispose();
      material.dispose();
    }
  }
}
