#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './lib/server.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const referenceRoot = path.resolve(here, '..');
const dist = path.join(referenceRoot, 'dist');
if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('reference/dist is missing. Run "pnpm build" first.');
  process.exit(1);
}
const requestedPort = Number(process.argv[2] ?? 4173);
const server = await startServer(dist, Number.isFinite(requestedPort) ? requestedPort : 4173);
console.log(`AERVANE K65 reference: ${server.url}`);
console.log('Press Ctrl+C to stop.');
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    await server.close();
    process.exit(0);
  });
}
