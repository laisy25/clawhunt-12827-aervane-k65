#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { startServer } from './lib/server.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const referenceRoot = path.resolve(here, '..');
const packageRoot = path.resolve(referenceRoot, '..');
const distRoot = path.join(referenceRoot, 'dist');
const outDir = path.join(packageRoot, 'inputs', 'reference');
const evidenceDir = path.join(packageRoot, 'docs', 'evidence');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(evidenceDir, { recursive: true });

if (!fs.existsSync(path.join(distRoot, 'index.html'))) {
  console.error('reference/dist is missing. Run "pnpm build" first.');
  process.exit(1);
}

const server = await startServer(distRoot, 0);
const baseUrl = server.url;
const launchOptions = { headless: true, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--hide-scrollbars'] };
if (process.env.CHROME_PATH) launchOptions.executablePath = process.env.CHROME_PATH;
else launchOptions.channel = 'chrome';
const browser = await chromium.launch(launchOptions);

const shots = [
  { file: 'hero-1440x900.png', url: baseUrl, viewport: { width: 1440, height: 900 } },
  { file: 'lunar-1440x900.png', url: `${baseUrl}?color=lunar&switch=summit`, viewport: { width: 1440, height: 900 } },
  { file: 'abyss-1440x900.png', url: `${baseUrl}?color=abyss&switch=aster`, viewport: { width: 1440, height: 900 } },
  {
    file: 'exploded-1440x900.png',
    url: `${baseUrl}?color=lunar&switch=summit&exploded=1&hotspot=gasket`,
    viewport: { width: 1440, height: 900 },
    waitMs: 1200,
  },
  { file: 'mobile-390x844.png', url: baseUrl, viewport: { width: 390, height: 844 }, fullPage: true, waitMs: 900 },
];

const report = [];
const page = await browser.newPage({ viewport: shots[0].viewport, deviceScaleFactor: 1 });
for (const shot of shots) {
  await page.setViewportSize(shot.viewport);
  await page.goto(shot.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__AERVANE__?.ready === true, null, { timeout: 30000 });
  await page.waitForTimeout(shot.waitMs ?? 550);
  const file = path.join(outDir, shot.file);
  await page.screenshot({ path: file, fullPage: shot.fullPage === true });
  const info = await page.evaluate(() => ({
    state: window.__AERVANE__.state(),
    stats: window.__AERVANE__.stats(),
    bounds: window.__AERVANE__.bounds(),
    stage: (() => {
      const rect = document.getElementById('stage').getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    })(),
  }));
  report.push({ file: shot.file, url: shot.url, viewport: shot.viewport, fullPage: shot.fullPage === true, ...info });
  console.log(`captured ${shot.file}`);
}
await page.close();
await browser.close();
await server.close();

fs.writeFileSync(
  path.join(evidenceDir, 'capture.json'),
  `${JSON.stringify({ generatedAt: new Date().toISOString(), node: process.version, shots: report }, null, 2)}\n`,
  'utf8',
);
console.log('wrote docs/evidence/capture.json');
