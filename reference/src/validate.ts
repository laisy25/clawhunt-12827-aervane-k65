import type { GameData, KeyType, LayerId, Layers, Layout, Product } from './types';

const HEX = /^#[0-9a-fA-F]{6}$/;
const KEY_TYPES: KeyType[] = ['alpha', 'mod', 'accent'];
const LAYER_IDS: LayerId[] = ['bottom', 'pcb', 'plate', 'gasket', 'switches', 'case', 'keycaps'];
const HOTSPOT_PARTS = ['case', 'gasket', 'switch', 'keycap'] as const;

export class DataValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DataValidationError';
  }
}

function fail(message: string): never {
  throw new DataValidationError(message);
}

function finite(value: unknown, name: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(`${name} must be a finite number`);
}

function nonEmpty(value: unknown, name: string): asserts value is string {
  if (typeof value !== 'string' || value.trim().length === 0) fail(`${name} must be a non-empty string`);
}

function hex(value: unknown, name: string): void {
  if (typeof value !== 'string' || !HEX.test(value)) fail(`${name} must be a 6-digit hex colour`);
}

function unique(ids: string[], name: string): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) fail(`${name} contains duplicate id "${id}"`);
    seen.add(id);
  }
}

export function validateProduct(product: Product): void {
  if (!product || typeof product !== 'object') fail('product must be an object');
  nonEmpty(product.id, 'product.id');
  nonEmpty(product.brand, 'product.brand');
  nonEmpty(product.model, 'product.model');
  finite(product.basePrice, 'product.basePrice');
  if (product.basePrice <= 0) fail('product.basePrice must be positive');
  nonEmpty(product.currency, 'product.currency');
  nonEmpty(product.currencySymbol, 'product.currencySymbol');
  nonEmpty(product.disclosure, 'product.disclosure');

  if (!Array.isArray(product.colorways) || product.colorways.length === 0) {
    fail('product.colorways must contain at least one colourway');
  }
  unique(
    product.colorways.map((c) => c.id),
    'product.colorways',
  );
  product.colorways.forEach((c, i) => {
    nonEmpty(c.id, `colorways[${i}].id`);
    nonEmpty(c.name, `colorways[${i}].name`);
    nonEmpty(c.en, `colorways[${i}].en`);
    nonEmpty(c.caseName, `colorways[${i}].caseName`);
    for (const field of ['case', 'keycap', 'modifier', 'accent'] as const) {
      hex(c[field], `colorways[${i}].${field}`);
    }
  });

  if (!Array.isArray(product.switches) || product.switches.length === 0) {
    fail('product.switches must contain at least one switch');
  }
  unique(
    product.switches.map((s) => s.id),
    'product.switches',
  );
  product.switches.forEach((s, i) => {
    nonEmpty(s.id, `switches[${i}].id`);
    nonEmpty(s.name, `switches[${i}].name`);
    nonEmpty(s.type, `switches[${i}].type`);
    nonEmpty(s.description, `switches[${i}].description`);
    finite(s.force, `switches[${i}].force`);
    finite(s.preTravel, `switches[${i}].preTravel`);
    finite(s.totalTravel, `switches[${i}].totalTravel`);
    finite(s.priceDelta, `switches[${i}].priceDelta`);
    hex(s.color, `switches[${i}].color`);
    if (s.force <= 0) fail(`switches[${i}].force must be positive`);
    if (s.priceDelta < 0) fail(`switches[${i}].priceDelta must not be negative`);
  });

  if (!product.specs || typeof product.specs !== 'object') fail('product.specs must be an object');
  finite(product.specs.keys, 'product.specs.keys');
  if (!Number.isInteger(product.specs.keys) || product.specs.keys <= 0) {
    fail('product.specs.keys must be a positive integer');
  }
  finite(product.specs.weight, 'product.specs.weight');
  if (product.specs.weight <= 0) fail('product.specs.weight must be positive');
  for (const field of [
    'layout',
    'case',
    'dimensions',
    'mount',
    'keycaps',
    'interface',
    'hotswap',
    'backlight',
    'plate',
  ] as const) {
    nonEmpty(product.specs[field], `product.specs.${field}`);
  }
  finite(product.specs.polling, 'product.specs.polling');

  if (!Array.isArray(product.hotspots) || product.hotspots.length === 0) {
    fail('product.hotspots must contain at least one hotspot');
  }
  unique(
    product.hotspots.map((h) => h.id),
    'product.hotspots',
  );
  product.hotspots.forEach((h, i) => {
    nonEmpty(h.id, `hotspots[${i}].id`);
    nonEmpty(h.title, `hotspots[${i}].title`);
    nonEmpty(h.body, `hotspots[${i}].body`);
    if (!Number.isInteger(h.index) || h.index <= 0) fail(`hotspots[${i}].index must be a positive integer`);
    if (!HOTSPOT_PARTS.includes(h.part)) fail(`hotspots[${i}].part is not a known part`);
    if (!Array.isArray(h.anchor) || h.anchor.length !== 3) fail(`hotspots[${i}].anchor must have 3 numbers`);
    h.anchor.forEach((value, j) => finite(value, `hotspots[${i}].anchor[${j}]`));
  });
}

export function validateLayout(layout: Layout, product?: Product): void {
  if (!layout || typeof layout !== 'object') fail('layout must be an object');
  finite(layout.unitMm, 'layout.unitMm');
  finite(layout.rows, 'layout.rows');
  finite(layout.widthU, 'layout.widthU');
  finite(layout.heightU, 'layout.heightU');
  finite(layout.rowPitchU, 'layout.rowPitchU');
  finite(layout.keycapGapU, 'layout.keycapGapU');
  if (!Number.isInteger(layout.rows) || layout.rows <= 0) fail('layout.rows must be a positive integer');
  if (layout.unitMm <= 0) fail('layout.unitMm must be positive');
  if (layout.widthU <= 0) fail('layout.widthU must be positive');
  if (layout.rowPitchU <= 0) fail('layout.rowPitchU must be positive');
  if (Math.abs(layout.heightU - layout.rows * layout.rowPitchU) > 1e-9) {
    fail('layout.heightU must equal layout.rows × layout.rowPitchU');
  }
  if (layout.keycapGapU < 0 || layout.keycapGapU >= 1) fail('layout.keycapGapU must be in [0, 1)');
  if (!Array.isArray(layout.keys) || layout.keys.length === 0) fail('layout.keys must not be empty');

  unique(
    layout.keys.map((k) => k.id),
    'layout.keys',
  );
  const rows = new Map<number, typeof layout.keys>();
  for (const key of layout.keys) {
    nonEmpty(key.id, 'key.id');
    if (typeof key.label !== 'string') fail(`key "${key.id}" label must be a string`);
    if (!Number.isInteger(key.row) || key.row < 0 || key.row >= layout.rows) {
      fail(`key "${key.id}" has invalid row ${key.row}`);
    }
    if (!Number.isInteger(key.col) || key.col < 0) fail(`key "${key.id}" has invalid col ${key.col}`);
    finite(key.x, `key "${key.id}".x`);
    finite(key.w, `key "${key.id}".w`);
    if (key.x < -1e-9) fail(`key "${key.id}".x must not be negative`);
    if (key.w <= 0) fail(`key "${key.id}".w must be positive`);
    if (!KEY_TYPES.includes(key.type)) fail(`key "${key.id}" has unknown type "${key.type}"`);
    const list = rows.get(key.row) ?? [];
    list.push(key);
    rows.set(key.row, list);
  }

  if (rows.size !== layout.rows) fail('every layout row must contain at least one key');
  for (let row = 0; row < layout.rows; row += 1) {
    const list = (rows.get(row) ?? []).slice().sort((a, b) => a.col - b.col);
    if (list.length === 0) fail(`row ${row} is empty`);
    let cursor = 0;
    list.forEach((key, index) => {
      if (key.col !== index) fail(`row ${row} column ${index} is not contiguous`);
      if (Math.abs(key.x - cursor) > 1e-9) {
        fail(`row ${row} has a gap or overlap before key "${key.id}" (expected x=${cursor}, got ${key.x})`);
      }
      cursor += key.w;
    });
    if (Math.abs(cursor - layout.widthU) > 1e-9) {
      fail(`row ${row} is ${cursor}u wide; expected ${layout.widthU}u`);
    }
  }

  if (product && layout.keys.length !== product.specs.keys) {
    fail(`layout has ${layout.keys.length} keys but product.specs.keys is ${product.specs.keys}`);
  }
}

export function validateLayers(layers: Layers): void {
  if (!layers || typeof layers !== 'object') fail('layers must be an object');
  if (layers.t0 !== 0 || layers.t1 !== 1) fail('layers.t0/t1 must be 0 and 1');
  if (!Array.isArray(layers.layers) || layers.layers.length !== LAYER_IDS.length) {
    fail(`layers.layers must contain exactly ${LAYER_IDS.length} layers`);
  }
  unique(
    layers.layers.map((l) => l.id),
    'layers.layers',
  );
  for (const id of LAYER_IDS) {
    if (!layers.layers.some((l) => l.id === id)) fail(`layers.layers is missing "${id}"`);
  }
  let previous = -1;
  for (const layer of layers.layers) {
    nonEmpty(layer.label, `layer "${layer.id}".label`);
    finite(layer.offset, `layer "${layer.id}".offset`);
    if (layer.offset < 0) fail(`layer "${layer.id}".offset must not be negative`);
    if (layer.offset <= previous) fail('layer offsets must be strictly increasing');
    previous = layer.offset;
  }
  if (layers.layers[0].offset !== 0) fail('the first layer offset must be 0');
}

export function validateAll(data: GameData): void {
  validateProduct(data.product);
  validateLayout(data.layout, data.product);
  validateLayers(data.layers);
}
