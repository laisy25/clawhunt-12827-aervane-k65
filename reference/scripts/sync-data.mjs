#!/usr/bin/env node
/**
 * Copy the canonical input JSON into reference/public/data so the reference
 * can be built and served as a self-contained static directory. The copies are
 * byte-identical to inputs/data; tests/verify assert that.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const referenceRoot = path.resolve(here, '..');
const packageRoot = path.resolve(referenceRoot, '..');
const sourceDir = path.join(packageRoot, 'inputs', 'data');
const targetDir = path.join(referenceRoot, 'public', 'data');
const files = ['product.json', 'layout.json', 'layers.json'];

fs.mkdirSync(targetDir, { recursive: true });

let changed = 0;
for (const file of files) {
  const source = path.join(sourceDir, file);
  const target = path.join(targetDir, file);
  const sourceBytes = fs.readFileSync(source);
  const exists = fs.existsSync(target);
  const same = exists && crypto.createHash('sha256').update(fs.readFileSync(target)).digest('hex') === crypto.createHash('sha256').update(sourceBytes).digest('hex');
  if (!same) {
    fs.writeFileSync(target, sourceBytes);
    changed += 1;
  }
}

if (process.argv.includes('--check')) {
  let mismatch = 0;
  for (const file of files) {
    const a = fs.readFileSync(path.join(sourceDir, file));
    const b = fs.readFileSync(path.join(targetDir, file));
    if (!a.equals(b)) mismatch += 1;
  }
  if (mismatch > 0) {
    console.error(`data copies out of sync: ${mismatch}/${files.length}`);
    process.exit(1);
  }
  console.log(`data copies in sync: ${files.length}/${files.length}`);
} else {
  console.log(`synced ${files.length} data files (${changed} changed)`);
}
