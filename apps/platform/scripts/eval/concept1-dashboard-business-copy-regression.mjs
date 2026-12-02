#!/usr/bin/env node
/**
 * Ensures customer-facing dashboard copy avoids developer/staging terminology (35-widget surface).
 */
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const labJs = join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts');

const FILES = [
  'concept1-carousel-data.js',
  'concept1-row4-data.js',
  'concept1-render.js',
  'partials.js',
  'concept1-business-copy.js',
  'concept1-publication-analytics.js',
  'concept1-workspace.js',
  'data.js',
];

const FORBIDDEN = [
  /GET \/api/i,
  /tenant-work/i,
  /\bbootstrap\b/i,
  /\bhydrat/i,
  /dataScope=/i,
  /Connected staging/i,
  /staging catalogue/i,
  /Obligation status doughnut/i,
  /Connect to staging/i,
];

let fail = 0;
const hits = [];
for (const name of FILES) {
  const txt = readFileSync(join(labJs, name), 'utf8');
  for (const re of FORBIDDEN) {
    if (re.test(txt)) {
      fail += 1;
      hits.push({ file: name, pattern: re.source });
    }
  }
}

const carousel = readFileSync(join(labJs, 'concept1-carousel-data.js'), 'utf8');
if (carousel.includes("ariaLabel: 'Publications by type'") && carousel.includes('buildPublicationTypeDoughnutSegments')) {
  // pass
} else {
  fail += 1;
  hits.push({ file: 'concept1-carousel-data.js', pattern: 'pub-by-type wiring' });
}

const outDir = join(repo, 'docs/uat/evidence/wdg-def-dashboard-2026-12-02');
mkdirSync(outDir, { recursive: true });
const payload = {
  generatedAt: new Date().toISOString(),
  pass: fail === 0,
  fail,
  forbiddenHits: hits,
  filesScanned: FILES.length,
  widgetCatalogue: 35,
};
writeFileSync(join(outDir, 'DASHBOARD-BUSINESS-COPY-REGRESSION.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(payload.pass ? 'concept1-dashboard-business-copy-regression: PASS' : 'concept1-dashboard-business-copy-regression: FAIL');
if (hits.length) console.log(JSON.stringify(hits, null, 2));
process.exit(fail ? 1 : 0);