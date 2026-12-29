#!/usr/bin/env node
/**
 * Generate the deterministic, original design inputs for the AERVANE K65 item.
 *
 * Outputs:
 *   inputs/data/layout.json
 *   inputs/data/layers.json
 *   inputs/design/blueprint-top.svg
 *   inputs/design/exploded-stack.svg
 *   inputs/design/wireframe-desktop.svg
 *   inputs/design/wireframe-mobile.svg
 *   inputs/design/palette.svg
 *   inputs/SHA256SUMS
 *
 * The layout and layer tables are the single source of truth for both the SVG
 * drawings and the reference implementation. product.json is authored by hand.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const inputs = path.join(root, 'inputs');
const dataDir = path.join(inputs, 'data');
const designDir = path.join(inputs, 'design');

fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(designDir, { recursive: true });

const product = JSON.parse(fs.readFileSync(path.join(dataDir, 'product.json'), 'utf8'));
const colorway = product.colorways.find((c) => c.id === 'graphite');

// ---------------------------------------------------------------------------
// 1. Layout: 65%, 5 rows, 16u wide, 68 keys.
// ---------------------------------------------------------------------------
const ROWS = [
  [
    ['esc', 'ESC', 1, 'accent'],
    ['1', '1', 1, 'alpha'],
    ['2', '2', 1, 'alpha'],
    ['3', '3', 1, 'alpha'],
    ['4', '4', 1, 'alpha'],
    ['5', '5', 1, 'alpha'],
    ['6', '6', 1, 'alpha'],
    ['7', '7', 1, 'alpha'],
    ['8', '8', 1, 'alpha'],
    ['9', '9', 1, 'alpha'],
    ['0', '0', 1, 'alpha'],
    ['minus', '-', 1, 'alpha'],
    ['equal', '=', 1, 'alpha'],
    ['backspace', 'BACKSPACE', 2, 'mod'],
    ['del', 'DEL', 1, 'mod'],
  ],
  [
    ['tab', 'TAB', 1.5, 'mod'],
    ['q', 'Q', 1, 'alpha'],
    ['w', 'W', 1, 'alpha'],
    ['e', 'E', 1, 'alpha'],
    ['r', 'R', 1, 'alpha'],
    ['t', 'T', 1, 'alpha'],
    ['y', 'Y', 1, 'alpha'],
    ['u', 'U', 1, 'alpha'],
    ['i', 'I', 1, 'alpha'],
    ['o', 'O', 1, 'alpha'],
    ['p', 'P', 1, 'alpha'],
    ['lbracket', '[', 1, 'alpha'],
    ['rbracket', ']', 1, 'alpha'],
    ['backslash', '\\', 1.5, 'alpha'],
    ['pgup', 'PGUP', 1, 'mod'],
  ],
  [
    ['caps', 'CAPS', 1.75, 'mod'],
    ['a', 'A', 1, 'alpha'],
    ['s', 'S', 1, 'alpha'],
    ['d', 'D', 1, 'alpha'],
    ['f', 'F', 1, 'alpha'],
    ['g', 'G', 1, 'alpha'],
    ['h', 'H', 1, 'alpha'],
    ['j', 'J', 1, 'alpha'],
    ['k', 'K', 1, 'alpha'],
    ['l', 'L', 1, 'alpha'],
    ['semicolon', ';', 1, 'alpha'],
    ['quote', "'", 1, 'alpha'],
    ['enter', 'ENTER', 2.25, 'accent'],
    ['pgdn', 'PGDN', 1, 'mod'],
  ],
  [
    ['lshift', 'SHIFT', 2.25, 'mod'],
    ['z', 'Z', 1, 'alpha'],
    ['x', 'X', 1, 'alpha'],
    ['c', 'C', 1, 'alpha'],
    ['v', 'V', 1, 'alpha'],
    ['b', 'B', 1, 'alpha'],
    ['n', 'N', 1, 'alpha'],
    ['m', 'M', 1, 'alpha'],
    ['comma', ',', 1, 'alpha'],
    ['period', '.', 1, 'alpha'],
    ['slash', '/', 1, 'alpha'],
    ['rshift', 'SHIFT', 1.75, 'mod'],
    ['up', 'UP', 1, 'mod'],
    ['end', 'END', 1, 'mod'],
  ],
  [
    ['lctrl', 'CTRL', 1, 'mod'],
    ['win', 'WIN', 1, 'mod'],
    ['lalt', 'ALT', 1, 'mod'],
    ['space', '', 7, 'mod'],
    ['ralt', 'ALT', 1, 'mod'],
    ['fn', 'FN', 1, 'mod'],
    ['rctrl', 'CTRL', 1, 'mod'],
    ['left', 'LEFT', 1, 'mod'],
    ['down', 'DOWN', 1, 'mod'],
    ['right', 'RIGHT', 1, 'mod'],
  ],
];

const keys = [];
for (let row = 0; row < ROWS.length; row += 1) {
  let x = 0;
  for (let col = 0; col < ROWS[row].length; col += 1) {
    const [id, label, w, type] = ROWS[row][col];
    keys.push({ id, label, row, col, x, w, type });
    x += w;
  }
  const width = ROWS[row].reduce((sum, entry) => sum + entry[2], 0);
  if (Math.abs(width - 16) > 1e-9) {
    throw new Error(`row ${row} is ${width}u wide; expected 16u`);
  }
}
if (keys.length !== 68) throw new Error(`layout has ${keys.length} keys; expected 68`);
if (keys.length !== product.specs.keys) {
  throw new Error(`layout key count ${keys.length} does not match product.specs.keys ${product.specs.keys}`);
}

const layout = {
  unitMm: 19.05,
  rows: 5,
  widthU: 16,
  heightU: 5,
  rowPitchU: 1,
  keycapGapU: 0.14,
  keys,
};
fs.writeFileSync(path.join(dataDir, 'layout.json'), `${JSON.stringify(layout, null, 2)}\n`, 'utf8');

// ---------------------------------------------------------------------------
// 2. Exploded layer offsets (t = 0 closed, t = 1 exploded).
// ---------------------------------------------------------------------------
const layers = {
  unit: 'u',
  t0: 0,
  t1: 1,
  layers: [
    { id: 'bottom', label: '下壳', offset: 0 },
    { id: 'pcb', label: 'PCB', offset: 0.38 },
    { id: 'plate', label: '定位板', offset: 0.58 },
    { id: 'gasket', label: 'Gasket', offset: 0.78 },
    { id: 'switches', label: '轴体', offset: 1.15 },
    { id: 'case', label: '上壳', offset: 1.75 },
    { id: 'keycaps', label: '键帽', offset: 2.45 },
  ],
};
fs.writeFileSync(path.join(dataDir, 'layers.json'), `${JSON.stringify(layers, null, 2)}\n`, 'utf8');

// ---------------------------------------------------------------------------
// SVG helpers
// ---------------------------------------------------------------------------
const FONT = "'Segoe UI', 'Helvetica Neue', Arial, 'Microsoft YaHei', 'Noto Sans SC', sans-serif";
const MONO = "ui-monospace, 'SFMono-Regular', Consolas, 'Liberation Mono', monospace";
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function svgOpen(w, h, title) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
  <defs>
    <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
      <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#1c1e23" stroke-width="1"/>
    </pattern>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="#8f8a7f"/>
    </marker>
  </defs>`;
}
function svgClose() {
  return '</svg>\n';
}
function text(x, y, value, size, fill = '#ece6da', weight = 400, anchor = 'start', family = FONT, extra = '') {
  return `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" ${extra}>${esc(value)}</text>`;
}
function line(x1, y1, x2, y2, stroke = '#5a574f', sw = 1, extra = '') {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
}
function rect(x, y, w, h, fill, stroke = 'none', sw = 1, rx = 0, extra = '') {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
}
function dimH(x1, x2, y, label) {
  return `${line(x1, y, x2, y, '#8f8a7f', 1, 'marker-start="url(#arrow)" marker-end="url(#arrow)"')}${text((x1 + x2) / 2, y - 8, label, 13, '#c8c1b2', 500, 'middle', MONO)}`;
}
function dimV(x, y1, y2, label) {
  return `${line(x, y1, x, y2, '#8f8a7f', 1, 'marker-start="url(#arrow)" marker-end="url(#arrow)"')}${text(x, y1 - 10, label, 13, '#c8c1b2', 500, 'middle', MONO)}`;
}

// ---------------------------------------------------------------------------
// 3. Blueprint: top view, exact layout, dimensions.
// ---------------------------------------------------------------------------
{
  const W = 1600;
  const H = 900;
  const S = 60;
  const cx = 800;
  const cy = 470;
  const parts = [];
  parts.push(svgOpen(W, H, 'AERVANE K65 top-view engineering drawing'));
  parts.push(rect(0, 0, W, H, '#0c0d10'));
  parts.push(rect(0, 0, W, H, 'url(#grid)'));
  parts.push(text(60, 62, 'AERVANE K65 / TOP VIEW', 26, '#f1ebdf', 600));
  parts.push(text(60, 90, '65% · 68 KEYS · 16u × 5u · 1u = 19.05 mm', 13, '#9d978b', 400, 'start', MONO));
  parts.push(text(1540, 62, 'DWG-01 · REV A · 2026-12', 12, '#9d978b', 400, 'end', MONO));
  parts.push(text(1540, 88, 'ORIGINAL CONCEPT ASSET · CC BY 4.0', 12, '#9d978b', 400, 'end', MONO));

  // case outlines
  const outerX = cx - (16.8 * S) / 2;
  const outerY = cy - (5.8 * S) / 2;
  const innerX = cx - (16.1 * S) / 2;
  const innerY = cy - (5.1 * S) / 2;
  parts.push(rect(outerX, outerY, 16.8 * S, 5.8 * S, '#15161a', '#8f8a7f', 1.4, 34));
  parts.push(rect(innerX, innerY, 16.1 * S, 5.1 * S, '#0f1013', '#3f3d38', 1, 24, 'stroke-dasharray="7 6"'));

  // keys
  for (const key of keys) {
    const kx = cx + (-8 + key.x) * S + 2;
    const ky = cy + (-2.5 + key.row) * S + 2;
    const kw = key.w * S - 4;
    const kh = S - 4;
    const fill = key.type === 'accent' ? colorway.accent : key.type === 'mod' ? '#26282d' : '#1b1c20';
    parts.push(rect(kx, ky, kw, kh, fill, '#5f5b53', 0.9, 8));
    if (key.label) {
      const size = key.label.length > 8 ? 9.5 : key.label.length > 5 ? 11 : 14;
      parts.push(text(kx + kw / 2, ky + kh / 2 + 1, key.label, size, '#f0eadf', 600, 'middle', FONT, 'dominant-baseline="central"'));
    }
  }

  // dimensions
  parts.push(dimH(cx - 8 * S, cx + 8 * S, 214, '16u = 304.8 mm'));
  parts.push(dimH(outerX, outerX + 16.8 * S, 168, '16.8u = 320 mm'));
  parts.push(dimV(1378, cy - 2.5 * S, cy + 2.5 * S, '5u = 95.25 mm'));
  parts.push(dimV(1420, outerY, outerY + 5.8 * S, '5.8u = 111 mm'));

  // notes
  const notes = [
    '1u = 19.05 mm. Case 16.8u × 5.8u; key field 16u × 5u.',
    'Keycap footprint 0.86u × 0.86u; gap 0.14u; sculpted top taper 6%.',
    'Row widths all 16u. Keys: 15 / 15 / 14 / 14 / 10 = 68.',
    'Accent keys: ESC, ENTER. All legends are drawn from layout.json.',
    'No external textures, models or fonts. All geometry is procedural.',
  ];
  parts.push(rect(60, 770, 760, 96, '#111216', '#2c2e33', 1, 6));
  notes.forEach((note, i) => {
    parts.push(`<circle cx="78" cy="${793 + i * 17}" r="2" fill="${colorway.accent}"/>`);
    parts.push(text(90, 797 + i * 17, note, 11.5, '#b7b1a5', 400, 'start', FONT));
  });

  // title block
  parts.push(rect(1140, 756, 400, 110, '#111216', '#2c2e33', 1, 6));
  parts.push(text(1160, 784, 'AERVANE / K65', 16, '#f1ebdf', 600));
  parts.push(text(1160, 806, '65% ALUMINUM MECHANICAL KEYBOARD', 10.5, '#9d978b', 400, 'start', MONO));
  parts.push(line(1160, 818, 1520, 818, '#2c2e33'));
  parts.push(text(1160, 839, 'UNIT 19.05 mm  ·  68 KEYS  ·  5 ROWS', 10.5, '#9d978b', 400, 'start', MONO));
  parts.push(text(1160, 858, 'FICTIONAL CONCEPT PRODUCT — NOT FOR SALE', 10.5, '#c88666', 400, 'start', MONO));
  parts.push(svgClose());
  fs.writeFileSync(path.join(designDir, 'blueprint-top.svg'), parts.join('\n'), 'utf8');
}

// ---------------------------------------------------------------------------
// 4. Exploded stack diagram.
// ---------------------------------------------------------------------------
{
  const W = 1600;
  const H = 900;
  const parts = [];
  const scale = 150;
  const baseY = 720;
  const bx = 700;
  const bw = 16.8 * 38;
  const bar = {
    bottom: { h: 20, fill: '#3a3d44', stroke: '#777469' },
    pcb: { h: 7, fill: '#1d3b2c', stroke: '#587d66' },
    plate: { h: 8, fill: '#585c63', stroke: '#a7a292' },
    gasket: { h: 6, fill: '#b96038', stroke: '#e2885b' },
    switches: { h: 26, fill: '#b9b4a7', stroke: '#e6dfd1' },
    case: { h: 24, fill: '#2b2d32', stroke: '#777469' },
    keycaps: { h: 28, fill: '#1b1c20', stroke: '#777469' },
  };
  parts.push(svgOpen(W, H, 'AERVANE K65 exploded stack diagram'));
  parts.push(rect(0, 0, W, H, '#0c0d10'));
  parts.push(rect(0, 0, W, H, 'url(#grid)'));
  parts.push(text(60, 62, 'AERVANE K65 / EXPLODED STACK', 26, '#f1ebdf', 600));
  parts.push(text(60, 90, '7 LAYERS · t = 1 · OFFSETS IN u · 1u = 19.05 mm', 13, '#9d978b', 400, 'start', MONO));
  parts.push(text(1540, 62, 'DWG-02 · REV A · 2026-12', 12, '#9d978b', 400, 'end', MONO));
  parts.push(text(1540, 88, 'ORIGINAL CONCEPT ASSET · CC BY 4.0', 12, '#9d978b', 400, 'end', MONO));

  // vertical guide
  parts.push(line(bx + bw / 2, 380, bx + bw / 2, baseY + 40, '#2f3136', 1, 'stroke-dasharray="4 8"'));

  for (const layer of layers.layers) {
    const { h: bh, fill, stroke } = bar[layer.id];
    const y = baseY - layer.offset * scale;
    const labelY = y - bh / 2;
    parts.push(rect(bx, y - bh, bw, bh, fill, stroke, 1.2, Math.min(8, bh / 2)));
    // keycap ticks
    if (layer.id === 'keycaps') {
      for (let i = 0; i < 16; i += 1) {
        const tx = bx + 20 + i * ((bw - 40) / 16);
        parts.push(line(tx, y - bh + 4, tx, y - 4, '#5f5b53', 1));
      }
    }
    if (layer.id === 'switches') {
      for (let i = 0; i < 16; i += 1) {
        const sx = bx + 26 + i * ((bw - 52) / 16);
        parts.push(rect(sx, y - bh + 6, 8, bh - 12, '#e2683c', 'none', 1, 1));
      }
    }
    if (layer.id === 'pcb') {
      for (let i = 0; i < 16; i += 1) {
        const sx = bx + 30 + i * ((bw - 60) / 16);
        parts.push(`<circle cx="${sx}" cy="${y - bh / 2}" r="2.4" fill="#c9a55b"/>`);
      }
    }
    // label left
    const ly = y - bh / 2 + 4;
    parts.push(text(90, ly, layer.id.toUpperCase(), 14, '#f1ebdf', 600, 'start', MONO));
    parts.push(text(210, ly, layer.label, 13, '#b7b1a5', 400, 'start', FONT));
    parts.push(text(360, ly, `+${layer.offset.toFixed(2)}u`, 13, '#e0a07d', 500, 'start', MONO));
    parts.push(line(440, y - bh / 2, bx - 12, y - bh / 2, '#3a3d44', 1));
    parts.push(`<circle cx="${bx - 12}" cy="${y - bh / 2}" r="2.5" fill="#8f8a7f"/>`);
    // offset right
    parts.push(text(bx + bw + 18, ly, `${(layer.offset * layout.unitMm).toFixed(1)} mm`, 11.5, '#8f8a7f', 400, 'start', MONO));
  }

  // t=0 inset
  parts.push(rect(60, 150, 260, 180, '#111216', '#2c2e33', 1, 6));
  parts.push(text(80, 178, 't = 0 / CLOSED', 13, '#f1ebdf', 600, 'start', MONO));
  const stack = [
    [0, 'bottom'], [0.38, 'pcb'], [0.58, 'plate'], [0.78, 'gasket'], [1.15, 'switches'], [1.75, 'case'], [2.45, 'keycaps'],
  ];
  // a compact closed-stack sketch: same order but compressed
  stack.forEach(([offset, id], i) => {
    const b = bar[id];
    const y = 300 - i * 11;
    parts.push(rect(86 + offset * 4, y - 5, 150 - i * 6, 6, b.fill, b.stroke, 0.8, 2));
  });
  parts.push(text(80, 318, 'all offsets × 0', 10.5, '#8f8a7f', 400, 'start', MONO));

  parts.push(text(60, 848, 'Layer order is bottom → keycaps; see inputs/data/layers.json for the machine-readable table.', 11.5, '#9d978b', 400));

  parts.push(rect(1140, 756, 400, 110, '#111216', '#2c2e33', 1, 6));
  parts.push(text(1160, 784, 'AERVANE / K65', 16, '#f1ebdf', 600));
  parts.push(text(1160, 806, 'EXPLODED ASSEMBLY / 7 LAYERS', 10.5, '#9d978b', 400, 'start', MONO));
  parts.push(line(1160, 818, 1520, 818, '#2c2e33'));
  parts.push(text(1160, 839, 'the only moving value is t ∈ [0, 1]', 10.5, '#9d978b', 400, 'start', MONO));
  parts.push(text(1160, 858, 'FICTIONAL CONCEPT PRODUCT — NOT FOR SALE', 10.5, '#c88666', 400, 'start', MONO));
  parts.push(svgClose());
  fs.writeFileSync(path.join(designDir, 'exploded-stack.svg'), parts.join('\n'), 'utf8');
}

// ---------------------------------------------------------------------------
// 5. Desktop wireframe.
// ---------------------------------------------------------------------------
{
  const W = 1600;
  const H = 900;
  const parts = [];
  parts.push(svgOpen(W, H, 'AERVANE K65 desktop wireframe'));
  parts.push(rect(0, 0, W, H, '#0c0d10'));
  parts.push(text(60, 54, 'AERVANE K65 / DESKTOP WIREFRAME', 24, '#f1ebdf', 600));
  parts.push(text(60, 80, '1440 × 900 · STAGE 1040 / PANEL 400 · GRID 8 px', 12, '#9d978b', 400, 'start', MONO));

  const x0 = 80;
  const y0 = 110;
  const stageW = 1040;
  const panelX = x0 + stageW + 12;
  const panelW = 388;
  parts.push(rect(x0, y0, stageW, 760, '#111216', '#3a3d44', 1.2, 4));
  parts.push(rect(panelX, y0, panelW, 760, '#0f1013', '#3a3d44', 1.2, 4));

  // stage
  parts.push(text(x0 + 28, y0 + 42, 'AERVANE', 16, '#f1ebdf', 600, 'start', MONO));
  parts.push(text(x0 + 170, y0 + 42, 'OBJECT 065 / 2026', 11, '#8f8a7f', 400, 'start', MONO));
  parts.push(text(x0 + 28, y0 + 170, 'K65', 116, '#f1ebdf', 300, 'start', "Georgia, 'Times New Roman', serif"));
  parts.push(text(x0 + 32, y0 + 200, '65% ALUMINUM MECHANICAL KEYBOARD', 11, '#9d978b', 400, 'start', MONO));
  parts.push(rect(x0 + 250, y0 + 250, 690, 250, 'none', '#5b574e', 1, 2, 'stroke-dasharray="8 6"'));
  parts.push(text(x0 + 595, y0 + 370, '3D PRODUCT', 18, '#b7b1a5', 500, 'middle', MONO));
  parts.push(text(x0 + 595, y0 + 396, 'orbit · zoom · reset', 11, '#79756b', 400, 'middle', MONO));
  parts.push(text(x0 + 595, y0 + 420, 'default camera ≈ 3/4 front-left', 11, '#79756b', 400, 'middle', MONO));
  // pins
  [['01', x0 + 490, y0 + 330], ['02', x0 + 760, y0 + 350], ['03', x0 + 650, y0 + 430], ['04', x0 + 400, y0 + 300]].forEach(([n, px, py]) => {
    parts.push(`<circle cx="${px}" cy="${py}" r="13" fill="#0c0d10" stroke="#e2683c" stroke-width="1.2"/>`);
    parts.push(text(px, py + 4, n, 10, '#f1ebdf', 600, 'middle', MONO));
  });
  parts.push(text(x0 + 28, y0 + 720, 'drag to orbit / scroll to zoom / double-click reset', 11, '#8f8a7f', 400, 'start', MONO));
  parts.push(text(x0 + 28, y0 + 742, '320 × 111 × 28 mm · 780 g · 68 keys', 11, '#8f8a7f', 400, 'start', MONO));
  parts.push(rect(x0 + 760, y0 + 680, 250, 58, '#15161a', '#3a3d44', 1, 4));
  parts.push(text(x0 + 776, y0 + 704, 'HOTSPOT DETAIL', 10, '#e0a07d', 600, 'start', MONO));
  parts.push(text(x0 + 776, y0 + 724, 'title / body / close', 10.5, '#9d978b', 400, 'start', MONO));

  // panel blocks
  const px = panelX + 24;
  let py = y0 + 42;
  const block = (title, h, body) => {
    parts.push(text(px, py, title, 11, '#e0a07d', 600, 'start', MONO));
    parts.push(line(px, py + 8, panelX + panelW - 24, py + 8, '#2c2e33'));
    parts.push(rect(px, py + 18, panelW - 48, h, 'none', '#2f3136', 1, 3, 'stroke-dasharray="5 5"'));
    if (body) parts.push(text(px + 12, py + 38, body, 10.5, '#8f8a7f', 400, 'start', MONO));
    py += h + 40;
  };
  block('01 / PRODUCT', 48, 'K65 · 65% 铝合金机械键盘 · price');
  block('02 / COLORWAY', 64, 'three swatches · case / keycap / modifier / accent');
  block('03 / SWITCH', 74, 'two options · force · travel · price delta');
  block('04 / STRUCTURE', 84, 'exploded toggle + 4 hotspot chips');
  block('05 / SPEC', 110, '6–8 spec rows · dimensions · weight · interface');
  parts.push(text(px, y0 + 742, '06 / FOOTER · copy link · reset view · disclosure', 10.5, '#9d978b', 400, 'start', MONO));
  parts.push(text(px, y0 + 760, 'panel scrolls on short viewports', 10, '#6f6b62', 400, 'start', MONO));

  parts.push(text(60, 890, 'All labels are original. No external fonts or images; system font stacks only.', 11, '#6f6b62', 400));
  parts.push(svgClose());
  fs.writeFileSync(path.join(designDir, 'wireframe-desktop.svg'), parts.join('\n'), 'utf8');
}

// ---------------------------------------------------------------------------
// 6. Mobile wireframe.
// ---------------------------------------------------------------------------
{
  const W = 800;
  const H = 900;
  const parts = [];
  parts.push(svgOpen(W, H, 'AERVANE K65 mobile wireframe'));
  parts.push(rect(0, 0, W, H, '#0c0d10'));
  parts.push(text(40, 54, 'AERVANE K65 / MOBILE WIREFRAME', 22, '#f1ebdf', 600));
  parts.push(text(40, 80, '390 × 844 · STAGE ≈ 52vh · PANEL SCROLLS', 12, '#9d978b', 400, 'start', MONO));
  parts.push(rect(40, 110, 280, 740, '#111216', '#3a3d44', 1.2, 14));
  parts.push(rect(40, 110, 280, 380, '#15161a', '#3a3d44', 1, 14));
  parts.push(text(60, 146, 'AERVANE', 12, '#f1ebdf', 600, 'start', MONO));
  parts.push(text(60, 220, 'K65', 64, '#f1ebdf', 300, 'start', "Georgia, 'Times New Roman', serif"));
  parts.push(text(60, 250, '65% / 68 KEYS', 10, '#9d978b', 400, 'start', MONO));
  parts.push(rect(60, 280, 240, 130, 'none', '#5b574e', 1, 2, 'stroke-dasharray="7 5"'));
  parts.push(text(180, 340, '3D PRODUCT', 12, '#b7b1a5', 500, 'middle', MONO));
  parts.push(text(180, 360, 'full-width, touch orbit', 9.5, '#79756b', 400, 'middle', MONO));
  parts.push(text(60, 450, 'hotspot pins scale 0.85', 9.5, '#8f8a7f', 400, 'start', MONO));
  parts.push(text(60, 470, 'hint hidden at < 600 px', 9.5, '#8f8a7f', 400, 'start', MONO));
  // panel
  parts.push(text(60, 520, 'PANEL', 11, '#e0a07d', 600, 'start', MONO));
  const mobileBlocks = ['price / title', 'colorway chips', 'switch chips', 'exploded + hotspots', 'spec grid (2 cols)', 'copy · reset · disclosure'];
  let my = 540;
  mobileBlocks.forEach((label, i) => {
    parts.push(rect(60, my, 240, 36, 'none', '#2f3136', 1, 3, 'stroke-dasharray="5 5"'));
    parts.push(text(72, my + 22, `${i + 1}. ${label}`, 10.5, '#8f8a7f', 400, 'start', MONO));
    my += 44;
  });
  parts.push(text(40, 890, 'No horizontal overflow. All controls meet 44 px touch targets.', 11, '#6f6b62', 400));

  // annotations to the right
  const ann = [
    ['Stage', 'canvas fills 390px width; aspect ~0.83'],
    ['Camera', 'tighter FOV 34; product fits width'],
    ['Panel', 'one column; overflow-y auto'],
    ['Targets', '44px min-height for chips/buttons'],
    ['Copy', 'short lines; no fixed-width text'],
  ];
  ann.forEach(([title, body], i) => {
    parts.push(text(380, 160 + i * 70, title.toUpperCase(), 11, '#e0a07d', 600, 'start', MONO));
    parts.push(text(380, 180 + i * 70, body, 11, '#9d978b', 400, 'start', MONO));
  });
  parts.push(svgClose());
  fs.writeFileSync(path.join(designDir, 'wireframe-mobile.svg'), parts.join('\n'), 'utf8');
}

// ---------------------------------------------------------------------------
// 7. Palette / material tokens.
// ---------------------------------------------------------------------------
{
  const W = 1600;
  const H = 900;
  const parts = [];
  parts.push(svgOpen(W, H, 'AERVANE K65 material and color tokens'));
  parts.push(rect(0, 0, W, H, '#0c0d10'));
  parts.push(text(60, 62, 'AERVANE K65 / MATERIAL & COLOR', 26, '#f1ebdf', 600));
  parts.push(text(60, 90, 'AUTHORED TOKENS · ALL VALUES ALSO IN inputs/data/product.json', 12, '#9d978b', 400, 'start', MONO));
  parts.push(text(1540, 62, 'DWG-03 · REV A · 2026-12', 12, '#9d978b', 400, 'end', MONO));

  product.colorways.forEach((c, i) => {
    const x = 60 + i * 500;
    const y = 140;
    parts.push(rect(x, y, 460, 360, '#111216', '#2c2e33', 1, 6));
    parts.push(text(x + 24, y + 40, `${c.en} / ${c.name}`, 18, '#f1ebdf', 600));
    parts.push(text(x + 24, y + 64, c.caseName, 12, '#9d978b', 400, 'start', MONO));
    const swatches = [
      ['case', c.case, '外壳'],
      ['keycap', c.keycap, '字母键'],
      ['modifier', c.modifier, '功能键'],
      ['accent', c.accent, '强调键'],
    ];
    swatches.forEach(([role, hex, label], j) => {
      const sy = y + 90 + j * 60;
      parts.push(rect(x + 24, sy, 72, 42, hex, '#5a574f', 1, 4));
      parts.push(text(x + 112, sy + 18, role.toUpperCase(), 11, '#e0a07d', 600, 'start', MONO));
      parts.push(text(x + 112, sy + 36, `${hex}  ${label}`, 11, '#b7b1a5', 400, 'start', MONO));
    });
  });

  // switch colors
  product.switches.forEach((s, i) => {
    const x = 60 + i * 740;
    const y = 560;
    parts.push(rect(x, y, 700, 150, '#111216', '#2c2e33', 1, 6));
    parts.push(text(x + 24, y + 40, `SWITCH ${s.name} / ${s.type}`, 16, '#f1ebdf', 600, 'start', MONO));
    parts.push(rect(x + 24, y + 62, 64, 42, s.color, '#5a574f', 1, 4));
    parts.push(text(x + 104, y + 78, `stem ${s.color}`, 11, '#b7b1a5', 400, 'start', MONO));
    parts.push(text(x + 104, y + 98, `${s.force} gf · ${s.preTravel.toFixed(1)} mm pre-travel · ${s.totalTravel.toFixed(1)} mm total`, 11, '#b7b1a5', 400, 'start', MONO));
    parts.push(text(x + 24, y + 128, `${s.description}`, 11, '#9d978b', 400, 'start', FONT));
  });

  // typography
  parts.push(text(60, 760, 'TYPE STACK', 11, '#e0a07d', 600, 'start', MONO));
  parts.push(text(60, 792, 'Display  Georgia, "Times New Roman", serif — 96–150 px / 300', 12, '#b7b1a5', 400, 'start', MONO));
  parts.push(text(60, 816, 'UI       system-ui, "Segoe UI", "Helvetica Neue", Arial, sans-serif — 12–16 px', 12, '#b7b1a5', 400, 'start', MONO));
  parts.push(text(60, 840, 'Mono     ui-monospace, "SFMono-Regular", Consolas, monospace — 10–12 px / tracked caps', 12, '#b7b1a5', 400, 'start', MONO));
  parts.push(text(60, 872, 'No external font files. Cross-machine rasterization differs; reference frames are not pixel-diffed.', 11, '#6f6b62', 400));

  parts.push(svgClose());
  fs.writeFileSync(path.join(designDir, 'palette.svg'), parts.join('\n'), 'utf8');
}

// ---------------------------------------------------------------------------
// 8. SHA-256 manifest for every input except the manifest itself.
// ---------------------------------------------------------------------------
function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}
const manifest = [];
for (const file of walk(inputs).sort()) {
  const rel = path.relative(root, file).split(path.sep).join('/');
  if (rel === 'inputs/SHA256SUMS') continue;
  const hash = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  manifest.push(`${hash}  ${rel}`);
}
fs.writeFileSync(path.join(inputs, 'SHA256SUMS'), `${manifest.join('\n')}\n`, 'utf8');

console.log(`wrote ${keys.length} keys, ${layers.layers.length} layers, 5 design SVGs, ${manifest.length} SHA-256 entries`);
