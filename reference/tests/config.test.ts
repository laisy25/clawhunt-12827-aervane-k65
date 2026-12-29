import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Product } from '../src/types';
import {
  buildQuery,
  colorwayAt,
  defaultState,
  formatPrice,
  hasHotspot,
  hasSwitch,
  normalizeState,
  parseQuery,
  priceFor,
  resolveColorway,
  resolveSwitch,
  switchAt,
} from '../src/config';

const here = path.dirname(fileURLToPath(import.meta.url));
const product = JSON.parse(
  fs.readFileSync(path.resolve(here, '..', '..', 'inputs', 'data', 'product.json'), 'utf8'),
) as Product;

describe('config state', () => {
  it('starts on graphite/aster with no hotspot and closed layers', () => {
    expect(defaultState(product)).toEqual({
      colorway: 'graphite',
      switchId: 'aster',
      exploded: false,
      hotspot: null,
    });
  });

  it('parses a full query and round-trips it', () => {
    const state = { colorway: 'abyss', switchId: 'summit', exploded: true, hotspot: 'switch' };
    const query = buildQuery(state);
    expect(query).toBe('?color=abyss&switch=summit&exploded=1&hotspot=switch');
    expect(parseQuery(product, query)).toEqual(state);
  });

  it('falls back on unknown values instead of inventing state', () => {
    expect(parseQuery(product, '?color=neon&switch=loud&exploded=maybe&hotspot=x')).toEqual({
      colorway: 'graphite',
      switchId: 'aster',
      exploded: false,
      hotspot: null,
    });
    expect(parseQuery(product, '?exploded=true')).toMatchObject({ exploded: true });
  });

  it('normalizes invalid state', () => {
    expect(normalizeState(product, { colorway: 'x', switchId: 'y', exploded: 1 as unknown as boolean, hotspot: 'z' })).toEqual({
      colorway: 'graphite',
      switchId: 'aster',
      exploded: false,
      hotspot: null,
    });
  });

  it('prices the product from data, never from a hard-coded table', () => {
    expect(priceFor(product, 'aster')).toBe(1299);
    expect(priceFor(product, 'summit')).toBe(1399);
    expect(formatPrice(product, 1299)).toBe('¥1,299');
    expect(formatPrice(product, 1399)).toBe('¥1,399');
  });

  it('resolves colorways and switches, and rejects unknown ids', () => {
    expect(resolveColorway(product, 'lunar').case).toBe('#c9c5b8');
    expect(resolveSwitch(product, 'summit').force).toBe(55);
    expect(() => resolveColorway(product, 'x')).toThrow();
    expect(() => resolveSwitch(product, 'x')).toThrow();
    expect(hasSwitch(product, 'aster')).toBe(true);
    expect(hasSwitch(product, 'nope')).toBe(false);
    expect(hasHotspot(product, 'gasket')).toBe(true);
    expect(hasHotspot(product, 'nope')).toBe(false);
    expect(colorwayAt(product, 2)?.id).toBe('abyss');
    expect(colorwayAt(product, 3)).toBeNull();
    expect(switchAt(product, 1)?.id).toBe('summit');
    expect(switchAt(product, 2)).toBeNull();
  });
});
