import type { ConfigState, GameData, Hotspot, ScreenPoint, Switch } from './types';
import { formatPrice, resolveSwitch } from './config';

export interface UIHandlers {
  onColorway(id: string): void;
  onSwitch(id: string): void;
  onToggleExploded(): void;
  onHotspot(id: string): void;
  onCloseHotspot(): void;
  onCopy(): void;
  onResetView(): void;
}

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as T;
}

function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export class ProductUI {
  private readonly data: GameData;
  private readonly handlers: UIHandlers;
  private readonly priceEl: HTMLElement;
  private readonly switchDescriptionEl: HTMLElement;
  private readonly explodeButton: HTMLButtonElement;
  private readonly hotspotsEl: HTMLElement;
  private readonly detailEl: HTMLElement;
  private readonly detailIndexEl: HTMLElement;
  private readonly detailTitleEl: HTMLElement;
  private readonly detailBodyEl: HTMLElement;
  private readonly hotspotListEl: HTMLElement;
  private readonly pins = new Map<string, HTMLButtonElement>();
  private readonly hotspotChips = new Map<string, HTMLButtonElement>();
  private readonly colorwayInputs = new Map<string, HTMLInputElement>();
  private readonly switchInputs = new Map<string, HTMLInputElement>();
  private readonly copyButton: HTMLButtonElement;
  private copyTimer: number | undefined;

  constructor(data: GameData, handlers: UIHandlers) {
    this.data = data;
    this.handlers = handlers;
    this.priceEl = byId<HTMLElement>('price');
    this.switchDescriptionEl = byId<HTMLElement>('switch-desc');
    this.explodeButton = byId<HTMLButtonElement>('explode');
    this.hotspotsEl = byId<HTMLElement>('hotspots');
    this.detailEl = byId<HTMLElement>('detail');
    this.detailIndexEl = byId<HTMLElement>('detail-index');
    this.detailTitleEl = byId<HTMLElement>('detail-title');
    this.detailBodyEl = byId<HTMLElement>('detail-body');
    this.hotspotListEl = byId<HTMLElement>('hotspot-list');
    this.copyButton = byId<HTMLButtonElement>('copy');

    this.buildColorways();
    this.buildSwitches();
    this.buildHotspotList();
    this.buildPins();
    this.buildSpecs();
    this.bind();
  }

  private buildColorways(): void {
    const container = byId<HTMLElement>('colorways');
    container.replaceChildren();
    for (const colorway of this.data.product.colorways) {
      const label = make('label', 'chip');
      const input = make('input');
      input.type = 'radio';
      input.name = 'colorway';
      input.value = colorway.id;
      input.id = `colorway-${colorway.id}`;
      const body = make('span', 'chip-body');
      const swatch = make('span', 'swatch');
      swatch.style.setProperty('--sw', colorway.case);
      const name = make('span', 'chip-name', colorway.name);
      const en = make('small', undefined, colorway.en);
      name.append(en);
      body.append(swatch, name);
      label.append(input, body);
      container.append(label);
      this.colorwayInputs.set(colorway.id, input);
      input.addEventListener('change', () => {
        if (input.checked) this.handlers.onColorway(colorway.id);
      });
    }
  }

  private buildSwitches(): void {
    const container = byId<HTMLElement>('switches');
    container.replaceChildren();
    for (const switchDef of this.data.product.switches) {
      const label = make('label', 'chip');
      const input = make('input');
      input.type = 'radio';
      input.name = 'switch';
      input.value = switchDef.id;
      input.id = `switch-${switchDef.id}`;
      const body = make('span', 'chip-body switch');
      const top = make('span', 'switch-top');
      top.append(make('span', 'switch-name', switchDef.name), make('span', 'switch-type', switchDef.type));
      const meta = make('span', 'switch-meta', `${switchDef.force} gf · ${switchDef.totalTravel.toFixed(1)} mm 行程`);
      const price = make('span', 'switch-meta', switchDef.priceDelta > 0 ? `+${this.data.product.currencySymbol}${switchDef.priceDelta}` : '基础价');
      body.append(top, meta, price);
      label.append(input, body);
      container.append(label);
      this.switchInputs.set(switchDef.id, input);
      input.addEventListener('change', () => {
        if (input.checked) this.handlers.onSwitch(switchDef.id);
      });
    }
  }

  private buildHotspotList(): void {
    this.hotspotListEl.replaceChildren();
    for (const hotspot of this.data.product.hotspots) {
      const button = make('button', 'hotspot-chip');
      button.type = 'button';
      button.dataset.hotspot = hotspot.id;
      button.setAttribute('aria-pressed', 'false');
      button.title = hotspot.title;
      button.append(make('span', undefined, String(hotspot.index).padStart(2, '0')), make('span', undefined, hotspot.title));
      this.hotspotListEl.append(button);
      this.hotspotChips.set(hotspot.id, button);
    }
  }

  private buildPins(): void {
    this.hotspotsEl.replaceChildren();
    for (const hotspot of this.data.product.hotspots) {
      const button = make('button', 'hotspot');
      button.type = 'button';
      button.dataset.hotspot = hotspot.id;
      button.textContent = String(hotspot.index).padStart(2, '0');
      button.setAttribute('aria-label', `结构标注 ${hotspot.index}：${hotspot.title}`);
      this.hotspotsEl.append(button);
      this.pins.set(hotspot.id, button);
    }
  }

  private buildSpecs(): void {
    const container = byId<HTMLDListElement>('specs');
    const specs = this.data.product.specs;
    const rows: Array<[string, string]> = [
      ['KEYS', `${specs.keys} / ${specs.layout}`],
      ['SIZE', specs.dimensions],
      ['WEIGHT', `${specs.weight} g`],
      ['CASE', specs.case],
      ['MOUNT', specs.mount],
      ['KEYCAPS', specs.keycaps],
    ];    container.replaceChildren();
    for (const [term, value] of rows) {
      container.append(make('dt', undefined, term), make('dd', undefined, value));
    }
  }

  private bind(): void {
    this.explodeButton.addEventListener('click', () => this.handlers.onToggleExploded());
    this.hotspotListEl.addEventListener('click', (event) => {
      const target = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-hotspot]');
      if (target?.dataset.hotspot) this.handlers.onHotspot(target.dataset.hotspot);
    });
    this.hotspotsEl.addEventListener('click', (event) => {
      const target = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-hotspot]');
      if (target?.dataset.hotspot) this.handlers.onHotspot(target.dataset.hotspot);
    });
    byId<HTMLButtonElement>('detail-close').addEventListener('click', () => this.handlers.onCloseHotspot());
    this.copyButton.addEventListener('click', () => this.handlers.onCopy());
    byId<HTMLButtonElement>('reset').addEventListener('click', () => this.handlers.onResetView());
  }

  setState(state: ConfigState, price: number): void {
    this.priceEl.textContent = formatPrice(this.data.product, price);

    for (const [id, input] of this.colorwayInputs) input.checked = id === state.colorway;
    for (const [id, input] of this.switchInputs) input.checked = id === state.switchId;

    const currentSwitch = resolveSwitch(this.data.product, state.switchId);
    this.setSwitchDescription(currentSwitch);

    this.explodeButton.setAttribute('aria-pressed', String(state.exploded));
    this.explodeButton.textContent = state.exploded ? '合拢视图' : '解剖视图';
    document.getElementById('stage')?.classList.toggle('is-exploded', state.exploded);

    for (const [id, button] of this.hotspotChips) {
      button.setAttribute('aria-pressed', String(id === state.hotspot));
    }
    for (const [id, pin] of this.pins) {
      pin.classList.toggle('is-active', id === state.hotspot);
    }

    this.setDetail(state.hotspot === null ? null : (this.data.product.hotspots.find((item) => item.id === state.hotspot) ?? null));
  }

  private setSwitchDescription(switchDef: Switch): void {
    this.switchDescriptionEl.textContent = `${switchDef.force} gf ${switchDef.type}轴 · ${switchDef.preTravel.toFixed(1)} mm 预行程 · ${switchDef.totalTravel.toFixed(1)} mm 总行程。${switchDef.description}`;
  }

  setDetail(hotspot: Hotspot | null): void {
    if (!hotspot) {
      this.detailEl.hidden = true;
      return;
    }
    this.detailIndexEl.textContent = `${String(hotspot.index).padStart(2, '0')} / ${hotspot.part.toUpperCase()}`;
    this.detailTitleEl.textContent = hotspot.title;
    this.detailBodyEl.textContent = hotspot.body;
    this.detailEl.hidden = false;
  }

  setPins(points: Record<string, ScreenPoint>): void {
    for (const [id, pin] of this.pins) {
      const point = points[id];
      if (!point || !point.visible) {
        pin.classList.add('is-offscreen');
        continue;
      }
      pin.classList.remove('is-offscreen');
      pin.style.transform = `translate(${Math.round(point.x)}px, ${Math.round(point.y)}px)`;
    }
  }

  finishLoading(): void {
    const loading = document.getElementById('loading');
    loading?.classList.add('is-done');
  }

  showFallback(message?: string): void {
    const fallback = document.getElementById('fallback');
    if (!fallback) return;
    fallback.hidden = false;
    const text = fallback.querySelector<HTMLParagraphElement>('p:last-child');
    if (text && message) text.textContent = text.textContent ? `${text.textContent} ${message}` : message;
    this.hotspotsEl.hidden = true;
    this.hotspotListEl.hidden = true;
    this.finishLoading();
  }

  showFatal(message: string): void {
    const fallback = document.getElementById('fallback');
    if (fallback) {
      fallback.hidden = false;
      const kicker = fallback.querySelector<HTMLParagraphElement>('.fallback-kicker');
      const title = fallback.querySelector<HTMLHeadingElement>('h2');
      const text = fallback.querySelector<HTMLParagraphElement>('p:last-child');
      if (kicker) kicker.textContent = 'INPUT DATA ERROR';
      if (title) title.textContent = '输入数据未能加载';
      if (text) text.textContent = message;
    }
    this.finishLoading();
  }

  setCopyLabel(label: string): void {
    this.copyButton.textContent = label;
    if (this.copyTimer !== undefined) window.clearTimeout(this.copyTimer);
    if (label !== '复制配置链接') {
      this.copyTimer = window.setTimeout(() => {
        this.copyButton.textContent = '复制配置链接';
      }, 1800);
    }
  }
}
