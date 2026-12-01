#!/usr/bin/env node
/**
 * Focused local smoke: operational #/dashboard uses Concept 1; MI untouched; no demo on operational model.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
let fail = 0;
const pass = (m) => console.log(`PASS: ${m}`);
const failMsg = (m) => {
  fail += 1;
  console.error(`FAIL: ${m}`);
};

const views = readFileSync(join(repo, 'design-lab/regulatory-intelligence/js/views.js'), 'utf8');
if (views.includes('renderOperationalConcept1Dashboard()')) pass('viewDashboard delegates to Concept 1');
else failMsg('viewDashboard Concept 1');

const header = readFileSync(
  join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts/concept1-header-route.js'),
  'utf8',
);
if (header.includes("path === '/dashboard'")) pass('route guard includes #/dashboard');
else failMsg('route guard');

const data = readFileSync(join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts/data.js'), 'utf8');
if (data.includes('buildOperationalDashboardModel') && data.includes('suppressDemo')) {
  pass('operational model strips demonstration fixtures');
} else failMsg('operational model');

const css = readFileSync(join(repo, 'design-lab/regulatory-intelligence/css/dashboard-concepts.css'), 'utf8');
if (css.includes('[data-dash-concept="1"]') && !css.includes('market-intel')) {
  pass('Concept 1 CSS scoped; no MI selectors');
} else failMsg('CSS scope');

const miDiff = execSync('git diff --stat -- design-lab/market-intel', { cwd: repo, encoding: 'utf8' });
if (!miDiff.trim()) pass('design-lab/market-intel unmodified');
else failMsg('MI modified');

const bundleOp = join(
  repo,
  'apps/platform/design-lab-bundle/regulatory-intelligence/js/dashboard-concepts/index.js',
);
const bundleTxt = readFileSync(bundleOp, 'utf8');
if (bundleTxt.includes('renderOperationalConcept1Dashboard')) pass('bundle synced operational export');
else failMsg('bundle sync');

if (existsSync(join(repo, 'design-lab/regulatory-intelligence/js/design-system/index.js'))) {
  pass('design-system scaffold');
} else failMsg('design-system scaffold');

console.log(`local-operational-concept1-smoke: ${fail ? 'FAIL' : 'PASS'}`);
process.exit(fail ? 1 : 0);
