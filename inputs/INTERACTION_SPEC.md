# INTERACTION_SPEC — AERVANE K65

## State

```ts
type ConfigState = {
  colorway: 'graphite' | 'lunar' | 'abyss';
  switchId: 'aster' | 'summit';
  exploded: boolean;
  hotspot: 'case' | 'gasket' | 'switch' | 'keycap' | null;
};
```

The state is the single source of truth for the UI, the 3D scene and the URL. Unknown
values are ignored and fall back to defaults (graphite, aster, closed, no hotspot) — the
page must not throw. `price = basePrice + switch.priceDelta`; never hard-code 1299/1399.

## URL

- `?color=<id>&switch=<id>&exploded=0|1&hotspot=<id>` (hotspot omitted when null).
- On every state change use `history.replaceState` (not push) so Back is not polluted.
- Reload / copy / open in a new tab restores the state. Invalid params fall back.
- `exploded=true` is accepted as true for tolerance; canonical output uses `1`.

## Controls

| Control | Behaviour |
| --- | --- |
| colourway radio (3) | changes case/keycap/modifier/accent; scene + URL + checked state; only one checked |
| switch radio (2) | changes price, stem colour, description, URL |
| `#explode` | toggles exploded true/false; `aria-pressed`; label 解剖视图 / 合拢视图 |
| 4 model pins + 4 panel chips | set hotspot; clicking the same active hotspot again closes it; header close and `Esc` close it |
| `#copy` | copies the current URL including state; success label 已复制 for ~1.8 s; failure label 复制失败 |
| `#reset` / `R` / double-click on canvas | reset camera to the default 3/4 view |
| `1` / `2` / `3` | colourway by index |
| `E` | toggle exploded |
| `Esc` | close hotspot |

Keyboard shortcuts are ignored when `event.metaKey/ctrlKey/altKey` is true or the target
is an `input`, `textarea`, `select` or contentEditable. The radio inputs are native and
keyboard accessible; their labels are the visible chips.

## 3D scene

- OrbitControls: left drag = orbit, wheel/pinch = dolly, no pan. Polar angle clamped to
  [0.28, 1.47] rad, distance [0.55, 1.7]× fit. Damping on except reduced motion.
- Default camera: 3/4 front-left; target (0, 0.62, 0). The fit width is 20u desktop, 18.8u
  mobile; FOV 30 desktop, 34 mobile. Bounds are checked by the verifier.
- Exploded: seven groups (bottom, pcb, plate, gasket, switches, case, keycaps) move only
  in Y by `offset * t`; offsets are read from `public/data/layers.json`. `t` eases to the
  target (`1 - exp(-7 dt)`); reduced motion snaps. Hotspot anchors are children of the
  layer groups, so pins move with their part.
- Hotspot anchors are in `product.json` and are local to the layer group. A pin is a DOM
  button positioned by projecting its anchor through the camera each frame; pins outside
  the stage are hidden. The panel chips remain usable in every case.
- Colourway: case material colour + keycap vertex colours (alpha/modifier/accent).
  Switch: stem material colour. Hotspot: the corresponding material gets a subtle
  orange emissive; legend/overlay stays legible.
- WebGL2 failure: catch and show `#fallback`; hide pins/hotspot list; panel still
  works and state still updates. No unhandled exception.

## Determinism / QA

`window.__AERVANE__` exists after data loads and the first render:

```ts
type AervaneApi = {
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
  stats(): {
    webgl: boolean;
    drawCalls: number; triangles: number;
    keyCount: number; legendCount: number;
    layerY: Record<'bottom'|'pcb'|'plate'|'gasket'|'switches'|'case'|'keycaps', number>;
    palette: { case: string; keycap: string; modifier: string; accent: string; stem: string };
    camera: { position: [number,number,number]; target: [number,number,number]; distance: number; fov: number; aspect: number };
    canvas: { width: number; height: number; cssWidth: number; cssHeight: number; pixelRatio: number };
    explodeT: number; explodeTarget: number; reducedMotion: boolean;
    geometries: number; textures: number;
  };
  bounds(): { left: number; top: number; right: number; bottom: number; width: number; height: number } | null;
  projectHotspot(id: string): { x: number; y: number; visible: boolean } | null;
  colorwayAt(index: number): object | null;
};
```

`bounds()` is the screen-space AABB of the whole keyboard (all layers) at the current
state. `stats().layerY` reports the group Y positions. The QA API is not required by the
normal UI path.

## Responsive

- ≥901 px: two-column grid, stage `1fr`, panel 340–400 px, no body scroll.
- ≤900 px: single column, stage 46vh (min 340/max 560), hero hidden, panel scrolls with
  the page. No horizontal overflow (checked at 390×844).
- `prefers-reduced-motion: reduce`: CSS transitions/animations ~0; the scene snaps
  exploded state; damping disabled. The page otherwise remains fully usable.

## Network and storage

- Only same-origin static files and `data/product.json`, `data/layout.json`,
  `data/layers.json` are requested at runtime. No CDN, analytics, fonts, images, models
  or service worker. No cookies, localStorage or sessionStorage.
- Data files are copied from `inputs/data` by `scripts/sync-data.mjs`; if you edit
  `inputs/data/product.json`, run `pnpm build` (or `pnpm dev`) and the UI must follow.
