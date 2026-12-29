import type { Layout } from './types';
import { validateLayout } from './validate';

export interface PositionedKey {
  id: string;
  label: string;
  row: number;
  col: number;
  x: number;
  w: number;
  type: 'alpha' | 'mod' | 'accent';
  cx: number;
  cz: number;
  width: number;
  depth: number;
}

/**
 * Place a layout in world units. 1u = 1 world unit; the key field is centred
 * on x=0/z=0. Rows run back (row 0, -z) to front (row 4, +z).
 */
export function positionKeys(layout: Layout): PositionedKey[] {
  validateLayout(layout);
  return layout.keys.map((key) => ({
    id: key.id,
    label: key.label,
    row: key.row,
    col: key.col,
    x: key.x,
    w: key.w,
    type: key.type,
    cx: -layout.widthU / 2 + key.x + key.w / 2,
    cz: -layout.heightU / 2 + (key.row + 0.5) * layout.rowPitchU,
    width: key.w - layout.keycapGapU,
    depth: layout.rowPitchU - layout.keycapGapU,
  }));
}

export function rowStats(layout: Layout): Array<{ row: number; keys: number; widthU: number }> {
  validateLayout(layout);
  const rows = new Map<number, { keys: number; widthU: number }>();
  for (const key of layout.keys) {
    const entry = rows.get(key.row) ?? { keys: 0, widthU: 0 };
    entry.keys += 1;
    entry.widthU += key.w;
    rows.set(key.row, entry);
  }
  return [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([row, value]) => ({ row, ...value }));
}

export const LEGEND_COLUMNS = 8;
export const LEGEND_ROWS = 9;

export function legendCells(keys: Array<{ id: string; label: string }>): Map<
  string,
  { col: number; row: number; u0: number; u1: number; v0: number; v1: number }
> {
  const cells = new Map<string, { col: number; row: number; u0: number; u1: number; v0: number; v1: number }>();
  keys.forEach((key, index) => {
    const col = index % LEGEND_COLUMNS;
    const row = Math.floor(index / LEGEND_COLUMNS);
    cells.set(key.id, {
      col,
      row,
      u0: col / LEGEND_COLUMNS,
      u1: (col + 1) / LEGEND_COLUMNS,
      v0: 1 - (row + 1) / LEGEND_ROWS,
      v1: 1 - row / LEGEND_ROWS,
    });
  });
  return cells;
}
