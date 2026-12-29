# Traceability — brief → implementation → checks

| Brief / round | Implementation | Automated check | Evidence |
| --- | --- | --- | --- |
| R1: 3D product, orbit/zoom, 3/4 view | `showcase.ts` camera fit; `model.ts` 68-key keyboard; `OrbitControls` | F1, V1, V2 | `verify.json`; `hero-1440x900.png` |
| R1: 68 keys, 16u rows, layout from data | `layout.ts`, `layout.json`, `validate.ts` | Q6, Q3; unit tests | `unit-tests.txt`; `blueprint-top.svg` |
| R1: three colourways + two switches + prices | `config.ts`, `product.json`, `ui.ts`, `model.ts` | F2, F3, V3, F12 | `verify.json`; `lunar-*`/`abyss-*` |
| R1: studio lighting/material/shadow | `showcase.ts` PMREM/lights/floor; `model.ts` materials | V6 (manual), F11 | `hero-*.png`, `exploded-*.png` |
| R1: no external assets, no runtime network | procedural textures; `data/*.json` same-origin | P3, F11 | `verify.json`; `SOURCES_AND_LICENSES.md` |
| R1: responsive 1440/390 | `style.css`; camera fit | V1, V7 | `mobile-390x844.png` |
| R2: seven-layer exploded view, exact offsets | `layers.json`, `model.ts` groups, `showcase.ts` tween | F4, V4, Q5 | `exploded-1440x900.png`; `exploded-stack.svg` |
| R2: four hotspots, pins track layers, close | `model.ts` anchors; `showcase.ts` projection; `ui.ts` detail card | F5, V4 | `verify.json` |
| R2: colourway changes case+keycaps; switch changes stem | `model.ts setColorway/setSwitch`; `ui.ts` radios | F2, F3, V3 | `verify.json` |
| R2: URL state, copy link, keyboard | `main.ts` URL/keydown; `config.ts`; `ui.ts` copy | F6, F7, F8 | `verify.json` |
| R2: data-driven price/spec | `product.json` → UI; `config.priceFor` | F12, Q1 | `verify.json`; `unit-tests.txt` |
| R3: deterministic data copies + checksums | `sync-data.mjs`; `generate-inputs.mjs`; `SHA256SUMS` | P5 | `verify.json` |
| R3: build/test/verify, size and render budgets | `verify.mjs`; package scripts | Q1, Q2, Q4 | `build.txt`; `verify.json` |
| R3: a11y, reduced motion, WebGL fallback | `index.html`; `ui.ts`; `showcase.ts`; `style.css` | F9, F10 | `verify.json` |
| R3: clean environment | lockfile; `clean-run.md` | Q7 | `clean-run.txt` |
| R3: rights/provenance | `LICENSE`, `LICENSE-ASSETS.md`, `AUTHORIZATION.md`, sources docs | P2, P3, P4 | repo docs |
| Scene/type uniqueness | `docs/dedup.md` | P6 | `dedup.md` |

## Rubric coverage

- **P1–P6**: package paths, licences, no restricted content, honest origin, deterministic
  inputs, dedup — `verify.mjs` structural checks.
- **V1–V4, V7**: bounds/palette/layer/count/viewport checks — `verify.mjs`; **V5–V6**
  manual visual review of the reference frames.
- **F1–F12**: Playwright interactions (orbit/zoom/reset, radios, explode, hotspots, URL,
  keyboard, clipboard, a11y/reduced motion, WebGL fallback, network/console, data
  substitution) — `verify.mjs`.
- **Q1–Q7**: unit tests, build sizes, counts, render cost, layer offsets, layout, clean
  copy — `verify.mjs`, `unit-tests.txt`, `build.txt`, `clean-run.txt`.

## Manual vs automated

`verify.json` marks only V5 (legend legibility) and V6 (materials/lighting) as MANUAL.
Everything else is PASS/FAIL. Q7 was MANUAL in the clean copy (no self-referential log)
and PASS in the primary copy after `clean-run.txt` was added. The final primary result is
30 PASS / 0 FAIL / 2 MANUAL. A reviewer still has to fill the two visual items in
`rubric/acceptance.md`; this package does not claim buyer acceptance.
