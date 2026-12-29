# Provenance

## What this is

AERVANE K65 is an **original synthetic** Visual Coding item built for a **product
showcase · 3D scene · hard** brief. It is **not** a de-identified real commission
(**不是真实委托**), and no real client, hardware brand or human practitioner is named,
quoted or impersonated. The product, brand and all specifications are **虚构**.

The brand AERVANE, model K65, prices, dimensions, weights, switch names, switch feel
descriptions and the three “client feedback” rounds are all fictional and were invented
for this item. The page labels the product as a fictional concept product and “非在售商品”.

## How it was produced

- The **AI agent** operating this package wrote the brief, invented the product and
  data, authored the SVG drawings, implemented the Three.js/TypeScript/Vite reference,
  wrote the tests and verifier, captured the reference frames, authored the rubric and
  compiled this provenance record. No human designer, engineer, photographer or
  “certified professional” reviewed or signed the package; no such claim is made.
- The keyboard is procedural: rounded-box keycaps, extruded aluminium frame and gasket,
  merged switch/PCB geometry, canvas legend atlas, canvas PCB/badge/floor textures,
  `RoomEnvironment` PMREM. No downloaded 3D model, image, HDRI, audio or font file is
  used. The only externally installed software is the dependency list in
  `reference/package.json` (see `THIRD_PARTY_NOTICES.md`).
- The design drawings and reference frames are generated from the same data that the
  reference reads:
  - `scripts/generate-inputs.mjs` builds `inputs/data/layout.json`,
    `inputs/data/layers.json` and the five SVGs;
  - `reference/scripts/capture.mjs` captures the PNG frames from the built reference at
    fixed states;
  - `scripts/generate-inputs.mjs` then writes `inputs/SHA256SUMS`.
- The product parameters were chosen for internal consistency, not measured from a real
  device. For example, 16u × 19.05 mm plus 0.4u case margins gives ~320 mm; the specs say
  320 × 111 × 28 mm. The 68-key layout is 15/15/14/14/10 keys per row, every row exactly
  16u.

## What “source” means here

The customer template allows either a de-identified real commission or a practitioner-made
project. This package follows **neither** by any claim: it is a transparently AI-authored
original synthetic study. The explanation is in `SOURCES_AND_LICENSES.md` and
`AUTHORIZATION.md`; no exemption or real-commission language is claimed. The buyer can
decide whether that provenance path is acceptable; the package does not misstate it.

## What is original

- The concept, name, Chinese/English copy, palette, code, layout data, drawings, SVG
  artwork, PCB/legend/badge textures, reference frames, rubric and evidence were created
  for this item.
- The keyboard layout is a standard 65% arrangement expressed as original data; no
  manufacturer's proprietary CAD, firmware or artwork was copied.
- `three.js` and other dependencies remain under their own licences.

## What is not included

No real customer identities, order history, production telemetry, personal data,
credentials, API keys, private communications, third-party photography, logos or audio.
No network service is contacted by the running page.
