import type { Colorway, ConfigState, Product, Switch } from './types';

export function hasColorway(product: Product, id: string): boolean {
  return product.colorways.some((colorway) => colorway.id === id);
}

export function hasSwitch(product: Product, id: string): boolean {
  return product.switches.some((item) => item.id === id);
}

export function hasHotspot(product: Product, id: string): boolean {
  return product.hotspots.some((item) => item.id === id);
}

export function resolveColorway(product: Product, id: string): Colorway {
  const found = product.colorways.find((colorway) => colorway.id === id);
  if (!found) throw new Error(`Unknown colourway: ${id}`);
  return found;
}

export function resolveSwitch(product: Product, id: string): Switch {
  const found = product.switches.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown switch: ${id}`);
  return found;
}

export function defaultState(product: Product): ConfigState {
  return {
    colorway: product.colorways[0].id,
    switchId: product.switches[0].id,
    exploded: false,
    hotspot: null,
  };
}

export function normalizeState(product: Product, state: ConfigState): ConfigState {
  return {
    colorway: hasColorway(product, state.colorway) ? state.colorway : product.colorways[0].id,
    switchId: hasSwitch(product, state.switchId) ? state.switchId : product.switches[0].id,
    exploded: state.exploded === true,
    hotspot: state.hotspot !== null && hasHotspot(product, state.hotspot) ? state.hotspot : null,
  };
}

export function parseQuery(product: Product, search: string): ConfigState {
  const params = new URLSearchParams(search);
  const defaults = defaultState(product);
  const color = params.get('color');
  const switchId = params.get('switch');
  const exploded = params.get('exploded');
  const hotspot = params.get('hotspot');
  return {
    colorway: color !== null && hasColorway(product, color) ? color : defaults.colorway,
    switchId: switchId !== null && hasSwitch(product, switchId) ? switchId : defaults.switchId,
    exploded: exploded === '1' || exploded === 'true',
    hotspot: hotspot !== null && hasHotspot(product, hotspot) ? hotspot : null,
  };
}

export function buildQuery(state: ConfigState): string {
  const params = new URLSearchParams();
  params.set('color', state.colorway);
  params.set('switch', state.switchId);
  params.set('exploded', state.exploded ? '1' : '0');
  if (state.hotspot !== null) params.set('hotspot', state.hotspot);
  return `?${params.toString()}`;
}

export function priceFor(product: Product, switchId: string): number {
  return product.basePrice + resolveSwitch(product, switchId).priceDelta;
}

export function formatPrice(product: Product, price: number): string {
  return `${product.currencySymbol}${new Intl.NumberFormat('en-US').format(price)}`;
}

export function colorwayAt(product: Product, index: number): Colorway | null {
  return product.colorways[index] ?? null;
}

export function switchAt(product: Product, index: number): Switch | null {
  return product.switches[index] ?? null;
}
