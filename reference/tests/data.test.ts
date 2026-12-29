import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { GameData, Layers, Layout, Product } from '../src/types';
import { validateAll, validateLayers, validateLayout, validateProduct } from '../src/validate';
import { positionKeys, rowStats } from '../src/layout';
import { priceFor } from '../src/config';

const here = path.dirname(fileURLToPath(import.meta.url));
const referenceRoot = path.resolve(here, '..');
const packageRoot = path.resolve(referenceRoot, '..');

function readJson<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(packageRoot, 'inputs', 'data', name), 'utf8')) as T;
}

const product = readJson<Product>('product.json');
const layout = readJson<Layout>('layout.json');
const layers = readJson<Layers>('layers.json');
const data: GameData = { product, layout, layers };

describe('authored inputs', () => {
  it('passes the complete structural validation', () => {
    expect(() => validateAll(data)).not.toThrow();
    expect(() => validateProduct(product)).not.toThrow();
    expect(() => validateLayout(layout, product)).not.toThrow();
    expect(() => validateLayers(layers)).not.toThrow();
  });

  it('has exactly 68 keys in the authored 65% layout', () => {
    expect(layout.keys).toHaveLength(68);
    expect(product.specs.keys).toBe(68);
    expect(rowStats(layout).map((row) => row.keys)).toEqual([15, 15, 14, 14, 10]);
    for (const row of rowStats(layout)) expect(row.widthU).toBe(16);
  });

  it('keeps the spacebar blank and has 67 legends', () => {
    const space = layout.keys.find((key) => key.id === 'space');
    expect(space?.label).toBe('');
    expect(layout.keys.filter((key) => key.label.length > 0)).toHaveLength(67);
    expect(layout.keys.filter((key) => key.type === 'accent').map((key) => key.id)).toEqual(['esc', 'enter']);
  });

  it('uses the documented 7 layer offsets in strictly increasing order', () => {
    expect(layers.layers.map((layer) => layer.id)).toEqual([
      'bottom',
      'pcb',
      'plate',
      'gasket',
      'switches',
      'case',
      'keycaps',
    ]);
    expect(layers.layers.map((layer) => layer.offset)).toEqual([0, 0.38, 0.58, 0.78, 1.15, 1.75, 2.45]);
  });

  it('has 4 hotspots with finite 3D anchors and unique ids', () => {
    expect(product.hotspots).toHaveLength(4);
    expect(new Set(product.hotspots.map((h) => h.id)).size).toBe(4);
    for (const hotspot of product.hotspots) {
      expect(hotspot.anchor).toHaveLength(3);
      expect(hotspot.anchor.every(Number.isFinite)).toBe(true);
      expect(hotspot.index).toBeGreaterThan(0);
    }
  });

  it('prices the two switch options exactly', () => {
    expect(product.basePrice).toBe(1299);
    expect(product.switches.map((item) => [item.id, item.priceDelta])).toEqual([
      ['aster', 0],
      ['summit', 100],
    ]);
    expect(priceFor(product, 'aster')).toBe(1299);
    expect(priceFor(product, 'summit')).toBe(1399);
  });

  it('ships byte-identical copies under reference/public/data', () => {
    for (const file of ['product.json', 'layout.json', 'layers.json']) {
      const source = fs.readFileSync(path.join(packageRoot, 'inputs', 'data', file));
      const copy = fs.readFileSync(path.join(referenceRoot, 'public', 'data', file));
      expect(copy.equals(source)).toBe(true);
    }
  });

  it('does not contain a non-empty label set larger than the atlas grid', () => {
    const positioned = positionKeys(layout);
    expect(positioned).toHaveLength(68);
    expect(new Set(positioned.map((key) => key.id)).size).toBe(68);
  });
});
