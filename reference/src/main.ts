import './style.css';
import { loadData } from './data';
import {
  buildQuery,
  colorwayAt,
  hasColorway,
  hasHotspot,
  hasSwitch,
  normalizeState,
  parseQuery,
  priceFor,
} from './config';
import { ProductUI, type UIHandlers } from './ui';
import { Showcase } from './showcase';
import type { Colorway, ConfigState, GameData, ScreenPoint } from './types';

interface AervaneApi {
  ready: boolean;
  version: string;
  state(): ConfigState & { price: number };
  setColorway(id: string): boolean;
  setSwitch(id: string): boolean;
  setExploded(on: boolean, instant?: boolean): void;
  setHotspot(id: string | null): boolean;
  resetView(): void;
  copyConfig(): Promise<void>;
  setMotion(reduced: boolean): void;
  stats(): Record<string, unknown>;
  bounds(): Record<string, number> | null;
  projectHotspot(id: string): ScreenPoint | null;
  colorwayAt(index: number): Colorway | null;
}

declare global {
  interface Window {
    __AERVANE__?: AervaneApi;
    __AERVANE_ERROR__?: string;
  }
}

let data!: GameData;
let ui!: ProductUI;
let state!: ConfigState;
let showcase: Showcase | null = null;
let reducedMotion = false;

const canvas = document.getElementById('scene') as HTMLCanvasElement | null;
if (!canvas) throw new Error('Missing #scene canvas');

function setUrl(): void {
  if (!data) return;
  const query = buildQuery(state);
  window.history.replaceState(null, '', `${window.location.pathname}${query}${window.location.hash}`);
}

function apply(next: ConfigState, options: { instantExploded?: boolean } = {}): void {
  const previous = state;
  state = normalizeState(data.product, next);
  const price = priceFor(data.product, state.switchId);
  ui.setState(state, price);
  if (showcase) {
    if (state.colorway !== previous.colorway) showcase.setColorway(state.colorway);
    if (state.switchId !== previous.switchId) showcase.setSwitch(state.switchId);
    if (state.hotspot !== previous.hotspot) showcase.setHotspot(state.hotspot);
    if (state.exploded !== previous.exploded || options.instantExploded === true) {
      showcase.setExploded(state.exploded, options.instantExploded === true);
    }
  }
  setUrl();
}

function selectColorway(id: string): boolean {
  if (!hasColorway(data.product, id)) return false;
  apply({ ...state, colorway: id });
  return true;
}

function selectSwitch(id: string): boolean {
  if (!hasSwitch(data.product, id)) return false;
  apply({ ...state, switchId: id });
  return true;
}

function selectHotspot(id: string | null): boolean {
  if (id !== null && !hasHotspot(data.product, id)) return false;
  apply({ ...state, hotspot: state.hotspot === id ? null : id });
  return true;
}

function setHotspotAbsolute(id: string | null): boolean {
  if (id !== null && !hasHotspot(data.product, id)) return false;
  apply({ ...state, hotspot: id });
  return true;
}

function toggleExploded(): void {
  apply({ ...state, exploded: !state.exploded });
}

async function copyConfig(): Promise<void> {
  const url = window.location.href;
  try {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
      throw new Error('clipboard unavailable');
    }
    await navigator.clipboard.writeText(url);
    ui.setCopyLabel('已复制');
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = url;
      area.setAttribute('readonly', 'true');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      ui.setCopyLabel(ok ? '已复制' : '复制失败');
    } catch {
      ui.setCopyLabel('复制失败');
    }
  }
}

const handlers: UIHandlers = {
  onColorway(id) {
    selectColorway(id);
  },
  onSwitch(id) {
    selectSwitch(id);
  },
  onToggleExploded() {
    toggleExploded();
  },
  onHotspot(id) {
    selectHotspot(id);
  },
  onCloseHotspot() {
    selectHotspot(null);
  },
  onCopy() {
    void copyConfig();
  },
  onResetView() {
    showcase?.resetView();
  },
};

const api: AervaneApi = {
  ready: false,
  version: '1.0.0',
  state() {
    return {
      ...state,
      price: priceFor(data.product, state.switchId),
    };
  },
  setColorway(id) {
    return selectColorway(id);
  },
  setSwitch(id) {
    return selectSwitch(id);
  },
  setExploded(on, instant = false) {
    apply({ ...state, exploded: on }, { instantExploded: instant });
  },
  setHotspot(id) {
    return setHotspotAbsolute(id);
  },
  resetView() {
    showcase?.resetView();
  },
  copyConfig,
  setMotion(reduced) {
    reducedMotion = reduced;
    showcase?.setReducedMotion(reduced);
  },
  stats() {
    if (!showcase) {
      return {
        webgl: false,
        colorway: state.colorway,
        switch: state.switchId,
        price: priceFor(data.product, state.switchId),
      };
    }
    return {
      ...showcase.getStats(),
      state: { ...state },
      price: priceFor(data.product, state.switchId),
    };
  },
  bounds() {
    return showcase ? { ...showcase.getBounds() } : null;
  },
  projectHotspot(id) {
    return showcase?.projectHotspot(id) ?? null;
  },
  colorwayAt(index) {
    return colorwayAt(data.product, index);
  },
};

function showFatal(message: string): void {
  window.__AERVANE_ERROR__ = message;
  const fallback = document.getElementById('fallback');
  const loading = document.getElementById('loading');
  if (fallback) {
    fallback.hidden = false;
    const kicker = fallback.querySelector<HTMLParagraphElement>('.fallback-kicker');
    const title = fallback.querySelector<HTMLHeadingElement>('h2');
    const body = fallback.querySelector<HTMLParagraphElement>('p:last-child');
    if (kicker) kicker.textContent = 'DATA LOAD ERROR';
    if (title) title.textContent = '无法加载输入数据';
    if (body) body.textContent = message;
  }
  loading?.classList.add('is-done');
}

async function boot(): Promise<void> {
  try {
    data = await loadData();
  } catch (error) {
    showFatal(error instanceof Error ? error.message : String(error));
    return;
  }

  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion = media.matches;
  state = normalizeState(data.product, parseQuery(data.product, window.location.search));

  ui = new ProductUI(data, handlers);
  ui.setState(state, priceFor(data.product, state.switchId));

  try {
    showcase = new Showcase(canvas as HTMLCanvasElement, data, state, { reducedMotion });
    showcase.setHotspotListener((points) => ui.setPins(points));
  } catch (error) {
    showcase = null;
    ui.showFallback(`WebGL2 初始化失败：${(error as Error).message}`);
  }

  ui.finishLoading();
  window.__AERVANE__ = api;
  api.ready = true;
  setUrl();
  window.dispatchEvent(new CustomEvent('aervane:ready'));

  media.addEventListener('change', () => {
    reducedMotion = media.matches;
    showcase?.setReducedMotion(reducedMotion);
  });

  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return;

    if (event.key === '1' || event.key === '2' || event.key === '3') {
      const colorway = colorwayAt(data.product, Number(event.key) - 1);
      if (colorway) {
        event.preventDefault();
        selectColorway(colorway.id);
      }
      return;
    }
    if (event.key === 'e' || event.key === 'E') {
      event.preventDefault();
      toggleExploded();
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      event.preventDefault();
      showcase?.resetView();
      return;
    }
    if (event.key === 'Escape' && state.hotspot !== null) {
      event.preventDefault();
      apply({ ...state, hotspot: null });
    }
  });

  window.addEventListener('pagehide', () => {
    showcase?.dispose();
  });
}

void boot();
