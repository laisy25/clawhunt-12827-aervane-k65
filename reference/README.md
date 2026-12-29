# Reference implementation

Three.js 0.188.0 + TypeScript 7.1.2 + Vite 8.4.6. Runtime dependency: `three` only.
No runtime network, cookies or storage; the page fetches three local JSON files.

## Run from a clean environment

```powershell
# from the package root
cd reference
pnpm install --frozen-lockfile
pnpm build
pnpm serve 4173        # http://127.0.0.1:4173/
```

Node.js 22.12+ (tested on 24.14.0) and a WebGL2-capable Chrome/Edge. `pnpm install`
needs registry access; the built page does not.

If you only want to inspect the built artifact, `reference/dist/` is committed and can
be served by any static server.

## Checks

```powershell
pnpm test       # 19 Vitest tests: data / config / layout
pnpm verify     # Playwright browser checks; writes ../docs/evidence/verify.json
pnpm capture    # re-capture the reference frames (optional)
```

`pnpm verify` needs a system Chrome/Chromium and `playwright-core` (dev dependency, no
browser download). Set `CHROME_PATH` to the browser executable if `channel: chrome`
cannot find it. The verifier starts its own static server on a random loopback port.

The verifier's automated items cover most of the rubric; `V5`/`V6` are intentionally
`MANUAL` (visual review). Any FAIL makes the command exit non-zero.

## Source map

| File | Role |
| --- | --- |
| `src/main.ts` | boot, state store, URL sync, keyboard shortcuts, `window.__AERVANE__` |
| `src/config.ts` | pure state/price/query helpers |
| `src/validate.ts` | data invariants (keys, rows, layers, colours, hotspots) |
| `src/layout.ts` | 68-key world placement and legend atlas cells |
| `src/legend.ts` | one 2048×2304 canvas legend atlas |
| `src/model.ts` | procedural keyboard, materials, merged geometry, layers, hotspots |
| `src/showcase.ts` | renderer, camera fit, PMREM, lights, floor, orbit controls, stats |
| `src/ui.ts` | DOM configurator, chips, pins, detail card, details |
| `src/style.css` | the complete visual system and responsive rules |
| `tests/*.test.ts` | data/config/layout invariants |
| `scripts/sync-data.mjs` | copy `inputs/data` → `public/data` and verify equality |
| `scripts/verify.mjs` | automated acceptance + evidence |
| `scripts/capture.mjs` | reference-frame capture |
| `scripts/serve.mjs` | static preview server for `dist/` |

## What is procedural

- 68 keycaps: rounded boxes merged into one geometry, per-vertex colours; top taper 6%.
- Legends: one canvas atlas (8×9 cells) + one merged quad mesh; white text tinted by the
  material; space is blank.
- Case: extruded rounded-rectangle frame with a hole; bottom shell rounded box.
- Gasket: extruded frame; plate: box; PCB: box + canvas texture (gold pads, traces,
  silkscreen); switches: merged housings + merged stems.
- Textures: legend atlas, PCB, front badge, floor alpha, all CanvasTexture; no files.
- Environment: `RoomEnvironment` PMREM (three addon, MIT).

## Controls

Drag to orbit; wheel/pinch to dolly; double-click or `R` resets. `1/2/3` select
colourways, `E` toggles the exploded view, `Esc` closes a hotspot. The panel has native
radio inputs, aria-pressed buttons, aria-live price and a focus-visible ring.

## Measured on the delivered source

- `pnpm test`: 19/19.
- `pnpm verify`: see `../docs/evidence/verify.json` (automated PASS; V5/V6 MANUAL).
- Build: JS ~163.5 KB gzip, CSS ~3.7 KB gzip.
- Default 1440×900: 20 draw calls, 237,136 triangles; 14 geometries, 8 textures stable.
- 68 keycaps, 67 legend quads, 7 layers, 4 hotspots.
- Headless Chromium + SwiftShader on Windows 11 / Node 24.14.0. Real GPU, Firefox,
  Safari/WebKit and physical phones were not verified; no FPS guarantee is made.

## Scope limits

No backend, accounts, checkout, audio, per-key typing, Bluetooth, RGB or firmware. The
page is a product showcase, not a production storefront. “Copy config” uses the clipboard
and the URL itself; nothing is persisted. The reference frames are composition targets,
not pixel diffs. Product brand/specs are fictional. See `../SOURCES_AND_LICENSES.md`.
