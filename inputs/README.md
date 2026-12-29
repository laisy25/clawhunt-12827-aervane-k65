# Inputs — AERVANE K65

Everything under `inputs/` is authored original material for this item; see
`../SOURCES_AND_LICENSES.md` and `../LICENSE-ASSETS.md` (CC BY 4.0). No external model,
photo, brand asset or production data is included.

## Data (single source of truth)

| File | What it defines |
| --- | --- |
| `data/product.json` | brand/model, price, 3 colourways (case/keycap/modifier/accent/case-line copy), 2 switches (force/travel/price delta/colour/description), specs, 4 hotspots with 3D anchors |
| `data/layout.json` | 68 keys: id, legend label, row, col, x, width, type; 5 rows × 16u; 1u = 19.05 mm; 0.14u keycap gap |
| `data/layers.json` | 7 exploded layers and t=1 offsets in u: bottom 0, pcb 0.38, plate 0.58, gasket 0.78, switches 1.15, case 1.75, keycaps 2.45 |

`../reference/public/data/` contains byte-identical copies, created by
`reference/scripts/sync-data.mjs`; `../reference/scripts/verify.mjs` checks equality.

## Design drawings (SVG)

| File | What it shows |
| --- | --- |
| `design/blueprint-top.svg` | top view, 68 keys, 16u × 5u field, 16.8u × 5.8u case, dimensions in u and mm, row counts 15/15/14/14/10 |
| `design/exploded-stack.svg` | 7-layer side elevation at t=1 with offsets and a t=0 inset |
| `design/wireframe-desktop.svg` | 1440×900 composition: stage, panel, controls, hotspot detail |
| `design/wireframe-mobile.svg` | 390×844 composition and touch-target notes |
| `design/palette.svg` | three colourways, switch stem colours, system font stacks |

All five are generated from the same data by `../scripts/generate-inputs.mjs`.

## Reference frames (PNG, 1440×900 unless noted)

| File | State |
| --- | --- |
| `reference/hero-1440x900.png` | graphite / ASTER / closed / no hotspot |
| `reference/lunar-1440x900.png` | lunar / SUMMIT / closed / no hotspot |
| `reference/abyss-1440x900.png` | abyss / ASTER / closed / no hotspot |
| `reference/exploded-1440x900.png` | lunar / SUMMIT / exploded / gasket hotspot open |
| `reference/mobile-390x844.png` | 390×844 full page, graphite / ASTER / closed |

They are Chromium screenshots of this reference at fixed states, captured by
`reference/scripts/capture.mjs`; they are targets for composition and colour, not
pixel-diff fixtures. System fonts and GPU rasterisation differ across machines.

## Specification documents

- `VISUAL_SPEC.md` — composition, hierarchy, colour tokens, material intent, target states.
- `INTERACTION_SPEC.md` — state schema, URL, keyboard, hotspot, QA API, responsive, fallback.

## Checksums

`SHA256SUMS` covers every file under `inputs/` except itself. Run:

```powershell
# from the package root
Get-Content inputs\SHA256SUMS | ForEach-Object {
  $hash, $path = $_ -split '  ', 2
  # compare with Get-FileHash -Algorithm SHA256
}
```

`reference/scripts/verify.mjs` performs this check in Node.
