export type KeyType = 'alpha' | 'mod' | 'accent';

export interface KeyDef {
  id: string;
  label: string;
  row: number;
  col: number;
  x: number;
  w: number;
  type: KeyType;
}

export interface Layout {
  unitMm: number;
  rows: number;
  widthU: number;
  heightU: number;
  rowPitchU: number;
  keycapGapU: number;
  keys: KeyDef[];
}

export interface Colorway {
  id: string;
  name: string;
  en: string;
  case: string;
  keycap: string;
  modifier: string;
  accent: string;
  caseName: string;
}

export interface Switch {
  id: string;
  name: string;
  type: string;
  force: number;
  preTravel: number;
  totalTravel: number;
  priceDelta: number;
  color: string;
  description: string;
}

export interface Specs {
  keys: number;
  layout: string;
  case: string;
  dimensions: string;
  weight: number;
  mount: string;
  keycaps: string;
  polling: number;
  interface: string;
  hotswap: string;
  backlight: string;
  plate: string;
}

export type HotspotPart = 'case' | 'gasket' | 'switch' | 'keycap';

export interface Hotspot {
  id: string;
  index: number;
  part: HotspotPart;
  title: string;
  body: string;
  anchor: [number, number, number];
}

export interface Product {
  id: string;
  brand: string;
  model: string;
  concept: string;
  year: number;
  currency: string;
  currencySymbol: string;
  basePrice: number;
  disclosure: string;
  colorways: Colorway[];
  switches: Switch[];
  specs: Specs;
  hotspots: Hotspot[];
}

export type LayerId = 'bottom' | 'pcb' | 'plate' | 'gasket' | 'switches' | 'case' | 'keycaps';

export interface LayerDef {
  id: LayerId;
  label: string;
  offset: number;
}

export interface Layers {
  unit: string;
  t0: number;
  t1: number;
  layers: LayerDef[];
}

export interface GameData {
  product: Product;
  layout: Layout;
  layers: Layers;
}

export interface ConfigState {
  colorway: string;
  switchId: string;
  exploded: boolean;
  hotspot: string | null;
}

export interface ScreenPoint {
  x: number;
  y: number;
  visible: boolean;
}
