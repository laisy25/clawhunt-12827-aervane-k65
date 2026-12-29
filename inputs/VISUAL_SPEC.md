# VISUAL_SPEC — AERVANE K65

This document describes the intended look. Exact pixels are not required; the binary
checks are in `../rubric/acceptance.md`. Reference frames are in `reference/`.

## Composition (desktop, 1440×900)

- **Stage** occupies the left `1fr`; **panel** is `clamp(340px, 30vw, 400px)` on the right,
  1 px hairline between them. No page-level scrolling at 1440×900.
- **Stage background**: radial charcoal `#26282e → #17181c → #090a0c`, with a subtle
  vignette. A soft floor pool (radial alpha) sits under the product; the floor is not a
  hard rectangle.
- **Topbar**: `AERVANE` at 12 px, 0.34em tracking, top-left; `OBJECT 065` + `CONCEPT / 2026`
  at 9 px top-right.
- **Hero title**: serif `K65`, 96–176 px, weight 300, top-left at ~98 px; subtitle
  `65% 铝合金机械键盘`. The title fades away when the exploded view is open so it never
  covers the stack.
- **Default camera**: 3/4 front-left, elevation ≈30°, target (0, 0.62, 0), fit width ≈20u.
  Product bounds: 82–96% of stage width, margins ≥24 px; exploded: margins ≥16 px.
- **Stage foot**: mono 9 px hints bottom-left; dimensions bottom-right.
- **Panel**: 24–28 px padding, charcoal `#0e0f12 → #0b0c0e`, hairline sections.
  Serif headline (`68 个按键，收进一块铝。`), 11.5 px lede, price 25 px, then colourway,
  switch, structure, spec, footer. The 6 spec rows are KEYS/SIZE/WEIGHT/CASE/MOUNT/KEYCAPS;
  the remaining product data is still in `product.json` and used in hotspots/copy.
- **Controls**: three colourway cards (swatch + name + EN), two switch cards
  (name/type/force/travel/price delta), an exploded pill, four hotspot chips, two footer
  buttons. All focus-visible states use a warm `#f2d4bd` outline.

## Colour tokens

| Role | Value |
| --- | --- |
| background | `#090a0c` – `#26282e` |
| panel | `#0d0e11` |
| ink | `#f1ebdf` |
| ink-2 | `#c8c1b3` |
| muted | `#928c80` |
| faint | `#6f6b62` |
| accent | `#e2683c` |
| accent-soft | `#e0a07d` |

Per-product colours are in `data/product.json`; the three colourways are intentionally
different in case/keycap/modifier, with the same orange accent. Use those exact hex
values in the 3D materials and the UI swatches.

## Typography

- Display: `Georgia, 'Times New Roman', Times, serif`, weight 300, negative tracking.
- UI: `system-ui, -apple-system, 'Segoe UI', 'Helvetica Neue', Arial, 'Microsoft YaHei',
  'Noto Sans SC', sans-serif`.
- Technical: `ui-monospace, 'SFMono-Regular', Consolas, 'Liberation Mono', monospace`,
  8–10 px, tracked caps.
- No external font files. Cross-machine rasterisation differs; reference frames are not
  pixel-diffed.

## Product reference

- 68 keys, 5 rows of 16u; keycaps 0.86u square (space 6.86u), 0.14u gap, 0.52u tall,
  top tapered inward 6%.
- Case: outer 16.8u × 5.8u; top frame 0.38u tall, 16.06u × 5.06u inner opening; bottom
  shell 0.42u tall; base y=0.
- Materials: anodized aluminium (metalness 0.84, roughness 0.33); PBT keycaps
  (metalness 0, roughness 0.7, clearcoat 0.14); silicone gasket (orange, roughness 0.9);
  steel plate; switch housings off-white; stems in the selected switch colour; PCB
  dark green with gold pads and silkscreen.
- Lighting: warm key directional (2.9), cool rim (1.2), warm fill (0.5), PMREM
  `RoomEnvironment` at 1.0, ACES tone mapping exposure 1.1, PCF shadows. The product
  casts a soft contact shadow onto the radial floor.
- Key legends: one 2048×2304 white-on-transparent atlas, 8 columns × 9 rows, one cell
  per key (space is blank). Legend quads are 0.5u, tinted warm white, alpha-tested.

## Target states

| File | colourway | switch | exploded | hotspot |
| --- | --- | --- | --- | --- |
| `reference/hero-1440x900.png` | graphite | ASTER | no | none |
| `reference/lunar-1440x900.png` | lunar | SUMMIT | no | none |
| `reference/abyss-1440x900.png` | abyss | ASTER | no | none |
| `reference/exploded-1440x900.png` | lunar | SUMMIT | yes | gasket |
| `reference/mobile-390x844.png` | graphite | ASTER | no | none |

## Mobile (390×844)

- Stage ~46vh (min 340 px, max 560 px), topbar visible, hero hidden so nothing covers
  the product; panel below in one column; no horizontal overflow.
- Hotspot pins 26 px; panel controls ≥44 px effective touch height (chips are ~60 px).
- Spec grid remains two columns; disclosure and footer buttons are reachable by scrolling.

## Boundaries

- No post-processing/bloom, no external HDRI, no downloaded model or texture.
- No environment beyond the studio floor; no room walls, no product packaging, no hand,
  no desk props.
- Do not replace the product with a box or a photo. The 68-key layout and the seven-layer
  stack are the identity of this item.
