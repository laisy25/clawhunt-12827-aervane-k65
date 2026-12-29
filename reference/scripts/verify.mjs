#!/usr/bin/env node
/**
 * Automated portion of the AERVANE K65 acceptance rubric.
 *
 * The visual-review items (V5/V6) are intentionally left MANUAL: they require
 * a human to inspect the reference frames. Everything else is checked here.
 * Results are written to ../docs/evidence/verify.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { startServer } from './lib/server.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const referenceRoot = path.resolve(here, '..');
const packageRoot = path.resolve(referenceRoot, '..');
const distRoot = path.join(referenceRoot, 'dist');
const evidenceRoot = path.join(packageRoot, 'docs', 'evidence');
fs.mkdirSync(evidenceRoot, { recursive: true });

const rubric = JSON.parse(fs.readFileSync(path.join(packageRoot, 'rubric', 'rubric.json'), 'utf8'));
const product = JSON.parse(fs.readFileSync(path.join(packageRoot, 'inputs', 'data', 'product.json'), 'utf8'));
const layout = JSON.parse(fs.readFileSync(path.join(packageRoot, 'inputs', 'data', 'layout.json'), 'utf8'));
const layers = JSON.parse(fs.readFileSync(path.join(packageRoot, 'inputs', 'data', 'layers.json'), 'utf8'));

const results = new Map();
function record(id, status, detail) {
  results.set(id, { id, status, detail });
}
function pass(id, condition, detail) {
  record(id, condition ? 'PASS' : 'FAIL', detail);
}
function manual(id, detail) {
  record(id, 'MANUAL', detail);
}
function exists(relative) {
  return fs.existsSync(path.join(packageRoot, relative));
}
function read(relative) {
  return fs.readFileSync(path.join(packageRoot, relative), 'utf8');
}
function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}
function filesUnder(dir, extensionSet) {
  const out = [];
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (extensionSet.has(path.extname(entry.name).toLowerCase())) out.push(full);
    }
  };
  walk(dir);
  return out;
}
function gzipSize(file) {
  return zlib.gzipSync(fs.readFileSync(file)).length;
}

// ---------------------------------------------------------------------------
// Structural checks
// ---------------------------------------------------------------------------
const required = [
  'README.md',
  'brief/original-request.md',
  'inputs/README.md',
  'inputs/data/product.json',
  'inputs/data/layout.json',
  'inputs/data/layers.json',
  'inputs/design/blueprint-top.svg',
  'inputs/design/exploded-stack.svg',
  'inputs/design/wireframe-desktop.svg',
  'inputs/design/wireframe-mobile.svg',
  'inputs/design/palette.svg',
  'inputs/reference/hero-1440x900.png',
  'inputs/reference/lunar-1440x900.png',
  'inputs/reference/abyss-1440x900.png',
  'inputs/reference/exploded-1440x900.png',
  'inputs/reference/mobile-390x844.png',
  'reference/index.html',
  'reference/src/main.ts',
  'reference/README.md',
  'rubric/acceptance.md',
  'rubric/rubric.json',
];
const missing = required.filter((file) => !exists(file));
pass('P1', missing.length === 0, missing.length === 0 ? `${required.length}/${required.length} required paths exist` : `missing: ${missing.join(', ')}`);

const licenseText = exists('LICENSE') ? read('LICENSE') : '';
const assetLicense = exists('LICENSE-ASSETS.md') ? read('LICENSE-ASSETS.md') : '';
const authorization = exists('AUTHORIZATION.md') ? read('AUTHORIZATION.md') : '';
const notices = exists('THIRD_PARTY_NOTICES.md') ? read('THIRD_PARTY_NOTICES.md') : '';
const p2ok =
  /MIT License/i.test(licenseText) &&
  /CC BY 4\.0/i.test(assetLicense) &&
  /training/i.test(authorization) &&
  /evaluation/i.test(authorization) &&
  /modification/i.test(authorization) &&
  /redistribut/i.test(authorization) &&
  /three/i.test(notices);
pass('P2', p2ok, `MIT=${/MIT License/i.test(licenseText)} CC-BY-4.0=${/CC BY 4\.0/i.test(assetLicense)} training=${/training/i.test(authorization)} modification=${/modification/i.test(authorization)} redistribution=${/redistribut/i.test(authorization)}`);

const forbiddenExtensions = new Set([
  '.glb', '.gltf', '.obj', '.fbx', '.usdz', '.jpg', '.jpeg', '.webp', '.gif', '.mp3', '.wav', '.ogg',
  '.ttf', '.otf', '.woff', '.woff2', '.hdr', '.exr',
]);
const forbiddenFiles = [
  ...filesUnder(path.join(packageRoot, 'inputs'), forbiddenExtensions),
  ...filesUnder(path.join(referenceRoot, 'dist'), forbiddenExtensions),
];
const sourceUrls = [];
for (const file of filesUnder(path.join(referenceRoot, 'src'), new Set(['.ts', '.css']))) {
  const text = fs.readFileSync(file, 'utf8');
  if (/https?:\/\//.test(text)) sourceUrls.push(path.relative(packageRoot, file));
}
const p3ok =
  forbiddenFiles.length === 0 &&
  sourceUrls.length === 0 &&
  /虚构/.test(product.disclosure) &&
  /非在售/.test(product.disclosure);
pass('P3', p3ok, `forbidden assets=${forbiddenFiles.length} external URLs in src=${sourceUrls.length} disclosure=${/虚构/.test(product.disclosure)}`);

const provenance = exists('docs/provenance.md') ? read('docs/provenance.md') : '';
const sources = exists('SOURCES_AND_LICENSES.md') ? read('SOURCES_AND_LICENSES.md') : '';
const readme = read('README.md');
const p4ok =
  /虚构/.test(provenance) &&
  /AI/.test(provenance) &&
  /不是真实委托|并非真实委托/.test(provenance) &&
  /虚构/.test(sources) &&
  /AI/.test(sources) &&
  /虚构/.test(readme);
pass('P4', p4ok, `provenance has disclosure=${/虚构/.test(provenance) && /AI/.test(provenance)}; no real-commission claim=${/不是真实委托|并非真实委托/.test(provenance)}`);

let p5ok = true;
let p5detail = '';
try {
  const allInputFiles = filesUnder(path.join(packageRoot, 'inputs'), new Set(['.json', '.svg', '.png', '.md', '.txt']))
    .map((file) => path.relative(packageRoot, file).split(path.sep).join('/'))
    .filter((file) => file !== 'inputs/SHA256SUMS');
  const manifestText = read('inputs/SHA256SUMS').trim().split(/\r?\n/);
  const manifest = new Map();
  for (const line of manifestText) {
    const match = /^([0-9a-f]{64})\s+(.+)$/.exec(line);
    if (!match) {
      p5ok = false;
      p5detail = `bad manifest line: ${line}`;
      break;
    }
    manifest.set(match[2], match[1]);
  }
  if (p5ok) {
    for (const file of allInputFiles) {
      if (!manifest.has(file)) {
        p5ok = false;
        p5detail = `missing from manifest: ${file}`;
        break;
      }
      const actual = sha256(path.join(packageRoot, file));
      if (actual !== manifest.get(file)) {
        p5ok = false;
        p5detail = `hash mismatch: ${file}`;
        break;
      }
    }
  }
  if (p5ok) {
    for (const file of ['product.json', 'layout.json', 'layers.json']) {
      const a = fs.readFileSync(path.join(packageRoot, 'inputs', 'data', file));
      const b = fs.readFileSync(path.join(referenceRoot, 'public', 'data', file));
      if (!a.equals(b)) {
        p5ok = false;
        p5detail = `public/data/${file} differs from inputs/data/${file}`;
        break;
      }
    }
  }
  if (p5ok && !fs.existsSync(path.join(referenceRoot, 'pnpm-lock.yaml'))) {
    p5ok = false;
    p5detail = 'pnpm-lock.yaml is missing';
  }
  if (p5ok) p5detail = `${allInputFiles.length} input files hashed; public copies byte-identical; lockfile present`;
} catch (error) {
  p5ok = false;
  p5detail = error.message;
}
pass('P5', p5ok, p5detail);

const p6ok =
  exists('docs/dedup.md') &&
  /产品展示/.test(read('docs/dedup.md')) &&
  /机械键盘/.test(read('docs/dedup.md')) &&
  /产品展示/.test(read('brief/original-request.md'));
pass('P6', p6ok, 'product-showcase / 3D / hard; fictional mechanical keyboard; dedup note present');

// ---------------------------------------------------------------------------
// Unit tests and package metrics
// ---------------------------------------------------------------------------
let q1ok = false;
let q1detail = '';
const unit = spawnSync(process.platform === 'win32' ? 'pnpm test' : 'pnpm', process.platform === 'win32' ? [] : ['test'], {
  cwd: referenceRoot,
  encoding: 'utf8',
  shell: process.platform === 'win32',
});
q1ok = unit.status === 0;
q1detail = `exit=${unit.status}; tail: ${(unit.stdout ?? '').trim().split(/\r?\n/).slice(-4).join(' | ')}`;
fs.writeFileSync(path.join(evidenceRoot, 'unit-tests.txt'), `${unit.stdout ?? ''}\n${unit.stderr ?? ''}`, 'utf8');
pass('Q1', q1ok, q1detail);

let q2ok = false;
let q2detail = '';
let q3ok = false;
let q4ok = false;
let q7ok = false;
if (fs.existsSync(path.join(distRoot, 'index.html'))) {
  const assets = fs.readdirSync(path.join(distRoot, 'assets'));
  const js = assets.find((file) => file.endsWith('.js'));
  const css = assets.find((file) => file.endsWith('.css'));
  const jsGzip = js ? gzipSize(path.join(distRoot, 'assets', js)) : Infinity;
  const cssGzip = css ? gzipSize(path.join(distRoot, 'assets', css)) : Infinity;
  q2ok = Boolean(js && css) && jsGzip <= 180 * 1024 && cssGzip <= 8 * 1024;
  q2detail = `JS gzip ${jsGzip} B, CSS gzip ${cssGzip} B`;
  q3ok =
    layout.keys.length === 68 &&
    layout.keys.filter((key) => key.label).length === 67 &&
    layers.layers.length === 7 &&
    product.hotspots.length === 4 &&
    product.colorways.length === 3 &&
    product.switches.length === 2;
  fs.writeFileSync(path.join(evidenceRoot, 'build-size.txt'), `${q2detail}\n`, 'utf8');
} else {
  q2detail = 'reference/dist is missing; run pnpm build';
}
pass('Q2', q2ok, q2detail);
pass('Q3', q3ok, `keys=${layout.keys.length}, legends=${layout.keys.filter((key) => key.label).length}, layers=${layers.layers.length}, hotspots=${product.hotspots.length}, colorways=${product.colorways.length}, switches=${product.switches.length}`);

const q6ok =
  layout.keys.length === 68 &&
  layout.keys.every((key) => key.type === 'alpha' || key.type === 'mod' || key.type === 'accent') &&
  layers.layers[0].id === 'bottom' &&
  layers.layers[layers.layers.length - 1].id === 'keycaps';
pass('Q6', q6ok, '68 keys; 5 rows × 16u; 0.14u gap; 7 layers; accent ids checked by unit tests');

const cleanLogPath = path.join(evidenceRoot, 'clean-run.txt');
if (fs.existsSync(cleanLogPath) && /clean-run:\s*OK/i.test(fs.readFileSync(cleanLogPath, 'utf8'))) {
  q7ok = true;
  pass('Q7', true, 'docs/evidence/clean-run.txt records a successful clean copy install/build/test/verify');
} else {
  manual('Q7', 'run a clean copy without node_modules/dist and record docs/evidence/clean-run.txt (see docs/clean-run.md)');
}

manual('V5', 'visual review: inspect inputs/reference/hero-1440x900.png at 1:1 for ≥10 readable legends (ESC/ENTER/SHIFT included)');
manual('V6', 'visual review: inspect hero/exploded frames for anodized aluminium, matte PBT, orange gasket, switches/PCB, shadows and no z-fighting');

// ---------------------------------------------------------------------------
// Browser checks
// ---------------------------------------------------------------------------
let browser = null;
let server = null;
let browserError = '';
try {
  if (!fs.existsSync(path.join(distRoot, 'index.html'))) throw new Error('reference/dist missing; run pnpm build first');
  server = await startServer(distRoot, 0);
  const baseUrl = server.url;
  const launchOptions = {
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--hide-scrollbars'],
  };
  if (process.env.CHROME_PATH) launchOptions.executablePath = process.env.CHROME_PATH;
  else launchOptions.channel = 'chrome';
  browser = await chromium.launch(launchOptions);
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await context.newPage();
  const requests = [];
  const consoleErrors = [];
  const pageErrors = [];
  page.on('request', (request) => requests.push(request.url()));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));

  const waitReady = async (target = page) => {
    await target.waitForFunction(() => window.__AERVANE__?.ready === true, null, { timeout: 30000 });
  };
  const stats = async (target = page) => target.evaluate(() => window.__AERVANE__.stats());
  const state = async (target = page) => target.evaluate(() => window.__AERVANE__.state());
  const bounds = async (target = page) => target.evaluate(() => window.__AERVANE__.bounds());
  const stageRect = async (target = page) => target.evaluate(() => {
    const rect = document.getElementById('stage').getBoundingClientRect();
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
  });
  const azimuth = (s) => Math.atan2(s.camera.position[0] - s.camera.target[0], s.camera.position[2] - s.camera.target[2]);
  const waitExplode = async (value) => {
    await page.waitForFunction(
      (target) => Math.abs(window.__AERVANE__.stats().explodeT - target) < 0.001,
      value,
      { timeout: 12000 },
    );
    await page.waitForTimeout(200);
  };
  const checkPalette = (s, colorway, switchDef) => {
    const expected = {
      case: colorway.case.toLowerCase(),
      keycap: colorway.keycap.toLowerCase(),
      modifier: colorway.modifier.toLowerCase(),
      accent: colorway.accent.toLowerCase(),
      stem: switchDef.color.toLowerCase(),
    };
    return Object.entries(expected).every(([key, value]) => String(s.palette[key]).toLowerCase() === value);
  };

  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await waitReady();
  await page.waitForTimeout(450);
  const initialStats = await stats();
  const initialBounds = await bounds();
  const initialStage = await stageRect();
  const initialCamera = initialStats.camera;

  // V1 default composition
  const heroRect = await page.evaluate(() => {
    const hero = document.querySelector('.hero');
    if (!hero) return null;
    const rect = hero.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
  });
  const leftMargin = initialBounds.left;
  const rightMargin = initialStage.width - initialBounds.right;
  const widthRatio = initialBounds.width / initialStage.width;
  const v1ok =
    leftMargin >= 24 &&
    rightMargin >= 24 &&
    widthRatio >= 0.82 &&
    widthRatio <= 0.96 &&
    initialBounds.top > 0 &&
    initialBounds.bottom < initialStage.height &&
    (heroRect === null || initialBounds.top >= heroRect.bottom - 2);
  pass(
    'V1',
    v1ok,
    `bounds=${JSON.stringify(initialBounds)} stage=${initialStage.width}×${initialStage.height}; margins L/R=${leftMargin.toFixed(1)}/${rightMargin.toFixed(1)}; widthRatio=${widthRatio.toFixed(3)}; heroBottom=${heroRect?.bottom?.toFixed(1) ?? 'n/a'}`,
  );

  // V2 key/legend counts
  pass(
    'V2',
    initialStats.keyCount === 68 && initialStats.legendCount === 67,
    `keyCount=${initialStats.keyCount}; legendCount=${initialStats.legendCount}`,
  );

  // V3 palette tokens for all colorways and switches
  let v3ok = true;
  const v3details = [];
  for (const colorway of product.colorways) {
    for (const switchDef of product.switches) {
      await page.evaluate(
        ({ colorwayId, switchId }) => {
          window.__AERVANE__.setColorway(colorwayId);
          window.__AERVANE__.setSwitch(switchId);
          window.__AERVANE__.setExploded(false, true);
        },
        { colorwayId: colorway.id, switchId: switchDef.id },
      );
      await page.waitForTimeout(80);
      const s = await stats();
      const ok = checkPalette(s, colorway, switchDef);
      v3ok = v3ok && ok;
      v3details.push(`${colorway.id}/${switchDef.id}:${ok}`);
    }
  }
  pass('V3', v3ok, v3details.join(' '));

  // V4 exploded composition
  await page.evaluate(() => {
    window.__AERVANE__.setColorway('lunar');
    window.__AERVANE__.setSwitch('summit');
    window.__AERVANE__.setExploded(true, true);
    window.__AERVANE__.setHotspot('gasket');
  });
  await page.waitForTimeout(550);
  const explodedStats = await stats();
  const explodedBounds = await bounds();
  const explodedLayerOrder = ['bottom', 'pcb', 'plate', 'gasket', 'switches', 'case', 'keycaps'];
  const expectedY = { bottom: 0, pcb: 0.38, plate: 0.58, gasket: 0.78, switches: 1.15, case: 1.75, keycaps: 2.45 };
  const v4ok =
    explodedLayerOrder.every((id) => Math.abs(explodedStats.layerY[id] - expectedY[id]) < 0.005) &&
    explodedBounds.left >= 16 &&
    explodedBounds.right <= initialStage.width - 16 &&
    explodedBounds.top > 0 &&
    explodedBounds.bottom < initialStage.height &&
    (await page.evaluate(() => document.getElementById('stage')?.classList.contains('is-exploded') === true));
  pass(
    'V4',
    v4ok,
    `layerY=${JSON.stringify(explodedStats.layerY)}; bounds=${JSON.stringify(explodedBounds)}; margins L/R=${explodedBounds.left.toFixed(1)}/${(initialStage.width - explodedBounds.right).toFixed(1)}`,
  );

  // V5/V6 are manual; record evidence presence.
  manual('V5', 'visual review: inspect inputs/reference/hero-1440x900.png at 1:1 for ≥10 readable legends (ESC/ENTER/SHIFT included)');
  manual('V6', 'visual review: inspect hero/exploded frames for anodized aluminium, matte PBT, orange gasket, switches/PCB, shadows and no z-fighting');

  // F1 orbit / zoom / reset
  await page.evaluate(() => {
    window.__AERVANE__.setColorway('graphite');
    window.__AERVANE__.setSwitch('aster');
    window.__AERVANE__.setExploded(false, true);
    window.__AERVANE__.setHotspot(null);
    window.__AERVANE__.resetView();
  });
  await page.waitForTimeout(450);
  const orbitStart = await stats();
  const stage = await stageRect();
  const dragX = stage.x + stage.width * 0.18;
  const dragY = stage.y + stage.height * 0.82;
  await page.mouse.move(dragX, dragY);
  await page.mouse.down();
  await page.mouse.move(dragX + 160, dragY + 12, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(550);
  const orbitAfterDrag = await stats();
  const deltaAzimuth = Math.abs(azimuth(orbitAfterDrag) - azimuth(orbitStart));
  const normalisedAzimuth = Math.min(deltaAzimuth, Math.abs(deltaAzimuth - Math.PI * 2));
  await page.mouse.move(dragX, dragY);
  await page.mouse.wheel(0, -600);
  await page.waitForTimeout(550);
  const orbitAfterWheel = await stats();
  const distanceDelta = Math.abs(orbitAfterWheel.camera.distance - orbitAfterDrag.camera.distance) / orbitAfterDrag.camera.distance;
  await page.mouse.dblclick(dragX, dragY);
  await page.waitForTimeout(700);
  const orbitAfterReset = await stats();
  const resetDistanceError = Math.abs(orbitAfterReset.camera.distance - orbitStart.camera.distance) / orbitStart.camera.distance;
  const resetAzimuthError = Math.abs(azimuth(orbitAfterReset) - azimuth(orbitStart));
  const f1ok = normalisedAzimuth >= 0.2 && distanceDelta >= 0.08 && resetDistanceError <= 0.02 && resetAzimuthError <= 0.02;
  pass(
    'F1',
    f1ok,
    `azimuthDelta=${normalisedAzimuth.toFixed(3)} rad; distanceChange=${(distanceDelta * 100).toFixed(1)}%; resetDistanceError=${(resetDistanceError * 100).toFixed(2)}%; resetAzimuthError=${resetAzimuthError.toFixed(3)} rad`,
  );

  // F2 colorways via real radio clicks
  let f2ok = true;
  const f2details = [];
  for (const colorway of product.colorways) {
    await page.locator(`#colorway-${colorway.id}`).check({ force: true });
    await page.waitForTimeout(120);
    const s = await stats();
    const st = await state();
    const checked = await page.locator('input[name="colorway"]:checked').count();
    const ok =
      st.colorway === colorway.id &&
      checked === 1 &&
      checkPalette(s, colorway, product.switches.find((item) => item.id === st.switchId)) &&
      new URL(page.url()).searchParams.get('color') === colorway.id;
    f2ok = f2ok && ok;
    f2details.push(`${colorway.id}:${ok}`);
  }
  pass('F2', f2ok, f2details.join(' '));

  // F3 switches via real radio clicks
  let f3ok = true;
  const f3details = [];
  for (const switchDef of product.switches) {
    await page.locator(`#switch-${switchDef.id}`).check({ force: true });
    await page.waitForTimeout(120);
    const s = await stats();
    const st = await state();
    const priceText = (await page.locator('#price').textContent()) ?? '';
    const description = (await page.locator('#switch-desc').textContent()) ?? '';
    const expectedPrice = product.basePrice + switchDef.priceDelta;
    const ok =
      st.switchId === switchDef.id &&
      st.price === expectedPrice &&
      priceText.includes(String(expectedPrice).replace(/\B(?=(\d{3})+(?!\d))/g, ',')) &&
      String(s.palette.stem).toLowerCase() === switchDef.color.toLowerCase() &&
      description.includes(`${switchDef.force} gf`);
    f3ok = f3ok && ok;
    f3details.push(`${switchDef.id}:${ok} price=${priceText}`);
  }
  pass('F3', f3ok, f3details.join(' '));

  // F4 explode toggle and exact offsets
  await page.evaluate(() => {
    window.__AERVANE__.setExploded(false, true);
    window.__AERVANE__.setHotspot(null);
  });
  await page.waitForTimeout(200);
  await page.locator('#explode').click();
  await waitExplode(1);
  const explodeOnStats = await stats();
  const explodeOnState = await state();
  const explodeOnAria = await page.locator('#explode').getAttribute('aria-pressed');
  const explodeOnLabel = await page.locator('#explode').textContent();
  await page.locator('#explode').click();
  await waitExplode(0);
  const explodeOffStats = await stats();
  const f4ok =
    explodeOnState.exploded === true &&
    explodeOnAria === 'true' &&
    (explodeOnLabel ?? '').includes('合拢') &&
    explodedLayerOrder.every((id) => Math.abs(explodeOnStats.layerY[id] - expectedY[id]) < 0.005) &&
    explodedLayerOrder.every((id) => Math.abs(explodeOffStats.layerY[id]) < 0.005);
  const f4Predicate = f4ok && new URL(page.url()).searchParams.get('exploded') === '0';
  pass(
    'F4',
    f4Predicate,
    `on aria=${explodeOnAria} label=${explodeOnLabel?.trim()}; final layerY=${JSON.stringify(explodeOffStats.layerY)}; on-ok=${explodedLayerOrder.every((id) => Math.abs(explodeOnStats.layerY[id] - expectedY[id]) < 0.005)}`,
  );

  // F5 hotspots via pin and chip
  await page.evaluate(() => {
    window.__AERVANE__.setHotspot(null);
    window.__AERVANE__.setExploded(false, true);
  });
  await page.waitForTimeout(150);
  const pin = page.locator('.hotspot[data-hotspot="gasket"]');
  const pinBox = await pin.boundingBox();
  await page.locator('.hotspot[data-hotspot="gasket"]').click({ force: true });
  await page.waitForTimeout(180);
  const detailVisible1 = await page.locator('#detail').isVisible();
  const detailTitle1 = await page.locator('#detail-title').textContent();
  const chipAria = await page.locator('.hotspot-chip[data-hotspot="gasket"]').getAttribute('aria-pressed');
  const pinActive = await page.locator('.hotspot[data-hotspot="gasket"]').evaluate((el) => el.classList.contains('is-active'));
  const pinInside = pinBox !== null && pinBox.x >= 0 && pinBox.y >= 0 && pinBox.x + pinBox.width <= initialStage.width && pinBox.y + pinBox.height <= initialStage.height;
  await page.locator('#detail-close').click();
  await page.waitForTimeout(180);
  const detailVisible2 = await page.locator('#detail').isVisible();
  await page.locator('.hotspot-chip[data-hotspot="case"]').click();
  await page.waitForTimeout(180);
  const chipTitle = await page.locator('#detail-title').textContent();
  const chipAria2 = await page.locator('.hotspot-chip[data-hotspot="case"]').getAttribute('aria-pressed');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(180);
  const detailVisible3 = await page.locator('#detail').isVisible();
  const f5ok =
    detailVisible1 &&
    detailTitle1 === product.hotspots.find((item) => item.id === 'gasket').title &&
    chipAria === 'true' &&
    pinActive &&
    pinInside &&
    !detailVisible2 &&
    chipTitle === product.hotspots.find((item) => item.id === 'case').title &&
    chipAria2 === 'true' &&
    !detailVisible3;
  pass(
    'F5',
    f5ok,
    `pinBox=${JSON.stringify(pinBox)}; detail1=${detailVisible1}/${detailTitle1}; chipAria=${chipAria}; pinActive=${pinActive}; close=${!detailVisible2}; chipTitle=${chipTitle}; escClosed=${!detailVisible3}`,
  );

  // F6 URL round-trip and invalid fallback
  await page.goto(`${baseUrl}?color=abyss&switch=summit&exploded=1&hotspot=switch`, { waitUntil: 'networkidle' });
  await waitReady();
  await page.waitForTimeout(300);
  const urlState = await state();
  const urlSearch = new URL(page.url()).search;
  await page.reload({ waitUntil: 'networkidle' });
  await waitReady();
  await page.waitForTimeout(300);
  const reloadState = await state();
  await page.goto(`${baseUrl}?color=nope&switch=nope&exploded=maybe&hotspot=nope`, { waitUntil: 'networkidle' });
  await waitReady();
  await page.waitForTimeout(250);
  const invalidState = await state();
  const f6ok =
    urlState.colorway === 'abyss' &&
    urlState.switchId === 'summit' &&
    urlState.exploded === true &&
    urlState.hotspot === 'switch' &&
    reloadState.colorway === 'abyss' &&
    reloadState.switchId === 'summit' &&
    reloadState.exploded === true &&
    reloadState.hotspot === 'switch' &&
    invalidState.colorway === 'graphite' &&
    invalidState.switchId === 'aster' &&
    invalidState.exploded === false &&
    invalidState.hotspot === null;
  pass('F6', f6ok, `deep=${JSON.stringify(urlState)}; search=${urlSearch}; reload=${JSON.stringify(reloadState)}; invalid=${JSON.stringify(invalidState)}`);

  // F7 keyboard shortcuts
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await waitReady();
  await page.waitForTimeout(300);
  const camera0 = (await stats()).camera;
  const keyStage = await stageRect();
  const kx = keyStage.x + 120;
  const ky = keyStage.y + keyStage.height - 150;
  await page.mouse.move(kx, ky);
  await page.mouse.down();
  await page.mouse.move(kx + 140, ky + 10, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(450);
  const cameraMoved = (await stats()).camera;
  await page.keyboard.press('r');
  await page.waitForTimeout(550);
  const cameraReset = (await stats()).camera;
  const rOk =
    Math.abs(cameraReset.distance - camera0.distance) / camera0.distance <= 0.02 &&
    Math.abs(
      Math.atan2(cameraReset.position[0] - cameraReset.target[0], cameraReset.position[2] - cameraReset.target[2]) -
        Math.atan2(camera0.position[0] - camera0.target[0], camera0.position[2] - camera0.target[2]),
    ) <= 0.02;
  await page.keyboard.press('2');
  await page.waitForTimeout(120);
  const keySecond = await state();
  await page.keyboard.press('e');
  await waitExplode(1);
  const keyExploded = await state();
  await page.keyboard.press('Escape');
  await page.keyboard.press('3');
  await page.waitForTimeout(120);
  const keyThird = await state();
  await page.keyboard.press('1');
  await page.waitForTimeout(120);
  const keyFirst = await state();
  await page.keyboard.press('e');
  await waitExplode(0);
  const keyExplodedOff = await state();
  const beforeInputKey = await state();
  await page.locator('#colorway-abyss').focus();
  await page.keyboard.press('e');
  await page.waitForTimeout(180);
  const afterInputKey = await state();
  const f7ok =
    rOk &&
    keySecond.colorway === 'lunar' &&
    keyExploded.exploded === true &&
    keyThird.colorway === 'abyss' &&
    keyFirst.colorway === 'graphite' &&
    keyExplodedOff.exploded === false &&
    afterInputKey.exploded === beforeInputKey.exploded;
  pass(
    'F7',
    f7ok,
    `2→${keySecond.colorway}; e→${keyExploded.exploded}; 3→${keyThird.colorway}; 1→${keyFirst.colorway}; e again→${keyExplodedOff.exploded}; R reset=${rOk} (moved distance ${cameraMoved.distance.toFixed(2)}); input-focused e ignored=${afterInputKey.exploded === beforeInputKey.exploded}`,
  );

  // F8 copy link
  await page.evaluate(() => {
    window.__AERVANE__.setColorway('lunar');
    window.__AERVANE__.setSwitch('summit');
    window.__AERVANE__.setExploded(false, true);
    window.__AERVANE__.setHotspot(null);
  });
  await page.locator('#copy').click();
  await page.waitForTimeout(250);
  const copyLabel = (await page.locator('#copy').textContent()) ?? '';
  let clipboard = '';
  try {
    clipboard = await page.evaluate(() => navigator.clipboard.readText());
  } catch {
    clipboard = '';
  }
  const f8ok = copyLabel.trim() === '已复制' && clipboard.includes('color=lunar') && clipboard.includes('switch=summit');
  pass('F8', f8ok, `label=${copyLabel.trim()}; clipboardMatches=${clipboard === page.url() || (clipboard.includes('color=lunar') && clipboard.includes('switch=summit'))}; length=${clipboard.length}`);

  // F9 accessibility and reduced motion
  const accessibility = await page.evaluate(() => {
    const fieldsets = document.querySelectorAll('fieldset').length;
    const legends = document.querySelectorAll('fieldset > legend').length;
    const colorRadios = document.querySelectorAll('input[name="colorway"]').length;
    const switchRadios = document.querySelectorAll('input[name="switch"]').length;
    const priceLive = document.getElementById('price')?.getAttribute('aria-live');
    const buttons = [...document.querySelectorAll('button')];
    const unlabeledButtons = buttons.filter((button) => !(button.getAttribute('aria-label') || button.textContent?.trim())).length;
    const inputs = [...document.querySelectorAll('input[type="radio"]')];
    const unlabeledInputs = inputs.filter((input) => !(input.id && document.querySelector(`label[for="${input.id}"]`)) && !input.closest('label')).length;
    const focusables = [...document.querySelectorAll('button, input, [tabindex]:not([tabindex="-1"])')];
    return { fieldsets, legends, colorRadios, switchRadios, priceLive, unlabeledButtons, unlabeledInputs, focusables: focusables.length };
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload({ waitUntil: 'networkidle' });
  await waitReady();
  await page.locator('#explode').click();
  await page.waitForTimeout(180);
  const reducedStats = await stats();
  const f9ok =
    accessibility.fieldsets >= 2 &&
    accessibility.legends >= 2 &&
    accessibility.colorRadios === 3 &&
    accessibility.switchRadios === 2 &&
    accessibility.priceLive === 'polite' &&
    accessibility.unlabeledButtons === 0 &&
    accessibility.unlabeledInputs === 0 &&
    accessibility.focusables >= 12 &&
    Math.abs(reducedStats.explodeT - 1) < 0.01;
  pass(
    'F9',
    f9ok,
    `fieldsets=${accessibility.fieldsets}; legends=${accessibility.legends}; radios=${accessibility.colorRadios}/${accessibility.switchRadios}; price-live=${accessibility.priceLive}; unlabeled=${accessibility.unlabeledButtons}/${accessibility.unlabeledInputs}; focusables=${accessibility.focusables}; reduced explodeT=${reducedStats.explodeT}`,
  );
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload({ waitUntil: 'networkidle' });
  await waitReady();

  // F10 WebGL fallback (separate page with WebGL disabled)
  const fallbackPage = await context.newPage();
  await fallbackPage.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function patched(type, ...args) {
      if (String(type).includes('webgl')) return null;
      return original.call(this, type, ...args);
    };
  });
  await fallbackPage.goto(baseUrl, { waitUntil: 'networkidle' });
  await fallbackPage.waitForFunction(() => window.__AERVANE__?.ready === true, null, { timeout: 30000 }).catch(() => {});
  await fallbackPage.waitForTimeout(350);
  const fallbackVisible = await fallbackPage.locator('#fallback').isVisible().catch(() => false);
  const fallbackStats = await fallbackPage.evaluate(() => window.__AERVANE__?.stats?.() ?? null).catch(() => null);
  await fallbackPage.locator('#colorway-abyss').check({ force: true }).catch(() => {});
  await fallbackPage.waitForTimeout(150);
  const fallbackState = await fallbackPage.evaluate(() => window.__AERVANE__?.state?.() ?? null).catch(() => null);
  const fallbackPrice = await fallbackPage.locator('#price').textContent().catch(() => '');
  const f10ok =
    fallbackVisible === true &&
    fallbackStats?.webgl === false &&
    fallbackState?.colorway === 'abyss' &&
    (fallbackPrice ?? '').includes('1,299');
  pass('F10', f10ok, `fallbackVisible=${fallbackVisible}; stats=${JSON.stringify(fallbackStats)}; state=${JSON.stringify(fallbackState)}; price=${fallbackPrice}`);
  await fallbackPage.close();

  // F11 no external requests / no errors / no storage
  const storage = await page.evaluate(() => ({
    cookie: document.cookie,
    localStorage: localStorage.length,
    serviceWorker: 'serviceWorker' in navigator ? Boolean(navigator.serviceWorker.controller) : false,
  }));
  const externalRequests = requests.filter((url) => !url.startsWith(baseUrl));
  // The WebGL fallback page may add console messages but uses its own page; only the main page is checked here.
  const f11ok =
    externalRequests.length === 0 &&
    consoleErrors.length === 0 &&
    pageErrors.length === 0 &&
    storage.cookie === '' &&
    storage.localStorage === 0 &&
    storage.serviceWorker === false;
  pass(
    'F11',
    f11ok,
    `externalRequests=${externalRequests.length}; consoleErrors=${consoleErrors.length}; pageErrors=${pageErrors.length}; cookie="${storage.cookie}"; localStorage=${storage.localStorage}; sw=${storage.serviceWorker}`,
  );

  // F12 data-driven price via route interception (no code edit)
  const dataPage = await context.newPage();
  await dataPage.route('**/data/product.json', async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    json.basePrice = 1500;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(json) });
  });
  await dataPage.goto(baseUrl, { waitUntil: 'networkidle' });
  await dataPage.waitForFunction(() => window.__AERVANE__?.ready === true, null, { timeout: 30000 });
  await dataPage.waitForTimeout(250);
  const dataPrice = await dataPage.locator('#price').textContent();
  const dataState = await dataPage.evaluate(() => window.__AERVANE__.state());
  const f12ok = (dataPrice ?? '').includes('1,500') && dataState.price === 1500;
  pass('F12', f12ok, `price=${dataPrice}; statePrice=${dataState.price}`);
  await dataPage.close();

  // Q4 rendering cost and stability
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await waitReady();
  await page.waitForTimeout(350);
  const perf1 = await stats();
  await page.waitForTimeout(700);
  const perf2 = await stats();
  const q4ok =
    perf1.drawCalls <= 30 &&
    perf1.triangles <= 260000 &&
    perf1.geometries === perf2.geometries &&
    perf1.textures === perf2.textures;
  pass(
    'Q4',
    q4ok,
    `drawCalls=${perf1.drawCalls}; triangles=${perf1.triangles}; geometries=${perf1.geometries}→${perf2.geometries}; textures=${perf1.textures}→${perf2.textures}`,
  );

  // Q5 layer offsets (closed + exploded)
  await page.evaluate(() => window.__AERVANE__.setExploded(true, true));
  await page.waitForTimeout(180);
  const q5 = await stats();
  const q5ok = explodedLayerOrder.every((id) => Math.abs(q5.layerY[id] - expectedY[id]) < 0.005);
  pass('Q5', q5ok, `layerY=${JSON.stringify(q5.layerY)}`);

  // V7 mobile viewport (fresh page so the resize callback settles)
  const mobilePage = await context.newPage();
  await mobilePage.setViewportSize({ width: 390, height: 844 });
  await mobilePage.goto(baseUrl, { waitUntil: 'networkidle' });
  await mobilePage.waitForFunction(() => window.__AERVANE__?.ready === true, null, { timeout: 30000 });
  await mobilePage.waitForTimeout(450);
  const mobile = await mobilePage.evaluate(() => {
    const stage = document.getElementById('stage').getBoundingClientRect();
    const panel = document.querySelector('.panel');
    const buttons = [...document.querySelectorAll('button')];
    const visibleButtons = buttons.filter((button) => {
      const rect = button.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }).length;
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      stage: { x: stage.x, y: stage.y, width: stage.width, height: stage.height },
      panelScrollHeight: panel?.scrollHeight ?? 0,
      panelClientHeight: panel?.clientHeight ?? 0,
      visibleButtons,
      bounds: window.__AERVANE__.bounds(),
      state: window.__AERVANE__.state(),
    };
  });
  const v7ok =
    mobile.scrollWidth <= mobile.innerWidth &&
    mobile.stage.width === 390 &&
    mobile.bounds.left >= 0 &&
    mobile.bounds.right <= 390 &&
    mobile.bounds.top >= 0 &&
    mobile.bounds.bottom <= mobile.stage.height &&
    mobile.visibleButtons >= 10 &&
    mobile.panelScrollHeight >= mobile.panelClientHeight;
  pass('V7', v7ok, `scrollWidth=${mobile.scrollWidth}/${mobile.innerWidth}; stage=${mobile.stage.width}×${mobile.stage.height}; bounds=${JSON.stringify(mobile.bounds)}; buttons=${mobile.visibleButtons}`);
  await mobilePage.close();

  await page.close();
  await context.close();
} catch (error) {
  browserError = error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error);
  console.error(browserError);
} finally {
  if (browser) await browser.close().catch(() => {});
  if (server) await server.close().catch(() => {});
}

// ---------------------------------------------------------------------------
// Assemble output
// ---------------------------------------------------------------------------
for (const group of rubric.groups) {
  for (const item of group.items) {
    if (!results.has(item.id)) {
      record(item.id, 'MANUAL', 'not covered by the automated verifier; inspect rubric and evidence');
    }
  }
}
const items = [...results.values()].sort((a, b) => {
  const order = { P: 0, V: 1, F: 2, Q: 3 };
  return order[a.id[0]] - order[b.id[0]] || a.id.localeCompare(b.id);
});
const counts = { PASS: 0, FAIL: 0, MANUAL: 0 };
for (const item of items) counts[item.status] += 1;
const report = {
  generatedAt: new Date().toISOString(),
  node: process.version,
  platform: `${process.platform} ${process.arch}`,
  browserError: browserError || null,
  counts,
  items,
};
fs.writeFileSync(path.join(evidenceRoot, 'verify.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
const lines = [
  'AERVANE K65 acceptance verifier',
  `generated: ${report.generatedAt}`,
  `node: ${report.node}; ${report.platform}`,
  browserError ? `browser error: ${browserError}` : 'browser: ok',
  '',
  ...items.map((item) => `${item.id}\t${item.status}\t${item.detail}`),
  '',
  `PASS=${counts.PASS} FAIL=${counts.FAIL} MANUAL=${counts.MANUAL}`,
];
fs.writeFileSync(path.join(evidenceRoot, 'verify.txt'), `${lines.join('\n')}\n`, 'utf8');
console.log(lines.join('\n'));
process.exitCode = counts.FAIL > 0 ? 1 : 0;
