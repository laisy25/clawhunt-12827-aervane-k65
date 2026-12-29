import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Layout } from '../src/types';
import { LEGEND_COLUMNS, LEGEND_ROWS, legendCells, positionKeys, rowStats } from '../src/layout';

const here = path.dirname(fileURLToPath(import.meta.url));
const layout = JSON.parse(
  fs.readFileSync(path.resolve(here, '..', '..', 'inputs', 'data', 'layout.json'), 'utf8'),
) as Layout;

describe('layout geometry', () => {
  it('centres the 16u × 5u key field on the origin', () => {
    const keys = positionKeys(layout);
    const xs = keys.map((key) => key.cx);
    const zs = keys.map((key) => key.cz);
    expect(Math.min(...xs) - 0.5).toBeCloseTo(-8, 9);
    expect(Math.max(...xs) + 0.5).toBeCloseTo(8, 9);
    expect(Math.min(...zs)).toBeCloseTo(-2, 9);
    expect(Math.max(...zs)).toBeCloseTo(2, 9);
  });

  it('keeps every row at exactly 16u and produces 15/15/14/14/10 keys', () => {
    expect(rowStats(layout).map((row) => row.widthU)).toEqual([16, 16, 16, 16, 16]);
    expect(rowStats(layout).map((row) => row.keys)).toEqual([15, 15, 14, 14, 10]);
  });

  it('uses a 0.14u gap for both axes', () => {
    const keys = positionKeys(layout);
    const one = keys.find((key) => key.id === 'q');
    expect(one?.width).toBeCloseTo(0.86, 9);
    expect(one?.depth).toBeCloseTo(0.86, 9);
    const space = keys.find((key) => key.id === 'space');
    expect(space?.width).toBeCloseTo(6.86, 9);
    expect(space?.cx).toBeCloseTo(-1.5, 9);
  });

  it('assigns every legend a unique atlas cell within 8×9', () => {
    const cells = legendCells(layout.keys);
    expect(cells.size).toBe(68);
    expect(LEGEND_COLUMNS * LEGEND_ROWS).toBeGreaterThanOrEqual(68);
    const seen = new Set<string>();
    for (const cell of cells.values()) {
      expect(cell.col).toBeGreaterThanOrEqual(0);
      expect(cell.col).toBeLessThan(LEGEND_COLUMNS);
      expect(cell.row).toBeGreaterThanOrEqual(0);
      expect(cell.row).toBeLessThan(LEGEND_ROWS);
      expect(cell.u1).toBeGreaterThan(cell.u0);
      expect(cell.v1).toBeGreaterThan(cell.v0);
      const key = `${cell.col}:${cell.row}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
    expect(cells.get('esc')?.col).toBe(0);
    expect(cells.get('space')?.row).toBe(7);
  });

  it('does not put two keys at the same point', () => {
    const keys = positionKeys(layout);
    const seen = new Set<string>();
    for (const key of keys) {
      const token = `${key.cx.toFixed(3)}:${key.cz.toFixed(3)}`;
      expect(seen.has(token)).toBe(false);
      seen.add(token);
    }
  });
});
