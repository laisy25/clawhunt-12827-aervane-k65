# Verification record

This record describes the run(s) on the delivered source tree. The package is a
benchmark item, not a shipped product; “PASS” below means the local check passed, not
that the buyer has accepted the item.

## Environment

- Windows 11 x64; PowerShell 7.
- Node **v24.14.0**; pnpm **9.15.4**.
- Chrome **159.0.8154.x**, headless, `--use-angle=swiftshader --enable-unsafe-swiftshader`.
- three **0.188.0**, Vite **8.4.6**, TypeScript **7.1.2**, Vitest **5.1.2**,
  playwright-core **1.66.1**.
- No network calls by the page; `pnpm install` used the registry once per copy.

## Commands actually run

| Command | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | exit 0 (primary and clean copy) |
| `pnpm build` | exit 0 |
| `pnpm test` | **19/19** pass |
| `pnpm verify` | **30 PASS / 0 FAIL / 2 MANUAL** (V5, V6 visual review) |
| clean-copy `pnpm install --frozen-lockfile && pnpm build && pnpm test && pnpm verify` | exit 0; clean verify 29 PASS / 0 FAIL / 3 MANUAL (V5, V6, Q7 self-reference) |
| `pnpm capture` | 5 PNG reference frames + `docs/evidence/capture.json` |

Raw outputs: `docs/evidence/unit-tests.txt`, `build.txt`, `verify.txt`, `verify.json`,
`clean-run.txt`, `capture.json`. `build.txt` was converted from PowerShell's UTF-16
redirection to UTF-8 for readability.

## Build/package measurements

- `dist/assets/index-*.js`: **644.68 kB**, **163.49 kB gzip** (limit 180 kB gzip).
- `dist/assets/index-*.css`: **13.14 kB**, **3.70 kB gzip** (limit 8 kB gzip).
- Default 1440×900: **20 draw calls**, **237,136 triangles**, 14 geometries, 8 textures,
  stable across consecutive frames (limits 30 / 260,000).
- 68 keycaps, 67 legend quads, 7 layers, 4 hotspots, 3 colourways, 2 switches.

## Layout/state measurements

- Layout: 68 keys; rows 15/15/14/14/10; every row exactly 16u; keycap gap 0.14u; 1u =
  19.05 mm; space 7u; ESC/ENTER accent.
- Layers t=0: all 0; t=1: `[0, 0.38, 0.58, 0.78, 1.15, 1.75, 2.45]` u
  (bottom, pcb, plate, gasket, switches, case, keycaps).
- Prices: ASTER ¥1,299; SUMMIT ¥1,399 (base 1299 + 100).
- URL round trip: `?color=abyss&switch=summit&exploded=1&hotspot=switch` restores after
  reload; invalid values fall back to graphite/aster/closed/no hotspot.
- Data substitution: changing `product.json` `basePrice` to 1500 (no code edit) shows
  ¥1,500; the verifier used Playwright route interception and reload.

## Visual checks

- Reference frames: `inputs/reference/hero-1440x900.png`, `lunar-1440x900.png`,
  `abyss-1440x900.png`, `exploded-1440x900.png`, `mobile-390x844.png`.
- Automated composition: default product width 903/1040 = 90.3% of the stage, margins
  55.7/45.3 px; exploded margins 37.3/26.1 px; both fully inside the stage.
- **V5/V6 are left MANUAL in `verify.json`.** The author's visual self-check at 1:1 found
  ESC/ENTER/SHIFT and other legends readable and the five material classes distinguishable;
  that is not an independent human review and is not claimed as acceptance. A reviewer
  should open the frames and record 是/否 in `rubric/acceptance.md`.

## Clean-copy run

See `docs/clean-run.md` and `docs/evidence/clean-run.txt`. The package was copied without
`node_modules` or `dist`; dependencies were installed from `pnpm-lock.yaml`; build, unit
tests and browser verification all exited 0. The clean copy's verifier reported 29 PASS /
0 FAIL / 3 MANUAL; in the primary copy, Q7 becomes PASS once the clean-run log exists
(final primary result: 30 PASS / 0 FAIL / 2 MANUAL).

## Not verified

- Physical mobile devices, Safari/WebKit, Firefox, hardware GPU frame rate, and DPR > 1
  displays. The automated mobile check is Chromium at 390×844 with DPR 1.
- Pixel-level visual identity across machines (system font rasterisation/GPU differ).
- Long-duration interaction stress, memory-leak soak beyond the short geometry/texture
  stability check, or accessibility-auditor scores (e.g. axe) are not claimed.
- No real customer, product or production data exists in the package, so data/consent
  review is limited to the synthetic inputs listed in `inputs/README.md`.

## Revision

The exact commit carrying this record is the delivery commit reported on the platform;
the evidence files and source tree in that commit are the tested tree. No source edits
were made between the final `pnpm verify` and packaging.
