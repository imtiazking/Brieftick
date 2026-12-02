#!/usr/bin/env node
/**
 * RI-OPS-001 regression — connected dashboard render guards and catalogue state access.
 */
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const labJs = join(repo, 'design-lab/regulatory-intelligence/js');
const outDir = join(repo, 'docs/uat/evidence/ri-ops-001-2026-12-02');
mkdirSync(outDir, { recursive: true });

let fail = 0;
const checks = [];
const pass = (id, detail = '') => checks.push({ id, ok: true, detail });
const failMsg = (id, detail = '') => {
  fail += 1;
  checks.push({ id, ok: false, detail });
};

function walkJs(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walkJs(full, acc);
    else if (name.endsWith('.js')) acc.push(full);
  }
  return acc;
}

const dashRoots = [
  join(labJs, 'dashboard-concepts'),
  join(labJs, 'platform', 'connected-catalogue.js'),
  join(labJs, 'platform', 'connected-calendar.js'),
];
const dashFiles = dashRoots.flatMap((p) => (statSync(p).isDirectory() ? walkJs(p) : [p]));

for (const file of dashFiles) {
  const rel = file.replace(repo + '\\', '').replace(repo + '/', '').replace(/\\/g, '/');
  const txt = readFileSync(file, 'utf8');
  if (/\bgetConnectedCatalogue\(\s*\)/.test(txt)) {
    failMsg(`no-bare-catalogue:${rel}`, 'getConnectedCatalogue() without state');
  }
}

const carousel = readFileSync(join(labJs, 'dashboard-concepts/concept1-carousel-data.js'), 'utf8');
if (/getConnectedCatalogue\((getState\(\)|st)\)/.test(carousel)) {
  pass('obligation-trend-state', 'connected catalogue uses explicit state');
} else failMsg('obligation-trend-state', 'missing getConnectedCatalogue(getState()|st)');

const guardPath = join(labJs, 'dashboard-concepts/concept1-widget-render-guard.js');
if (statSync(guardPath).isFile()) pass('widget-guard-module');
else failMsg('widget-guard-module', 'missing concept1-widget-render-guard.js');

const workspace = readFileSync(join(labJs, 'dashboard-concepts/concept1-workspace.js'), 'utf8');
if (workspace.includes('runConcept1WidgetRender')) pass('workspace-guard-wired');
else failMsg('workspace-guard-wired');

const slideIndex = readFileSync(join(labJs, 'dashboard-concepts/concept1-slide-index.js'), 'utf8');
if (slideIndex.includes('fallbackSlides')) pass('slide-index-isolated');
else failMsg('slide-index-isolated');

const catalog = readFileSync(join(labJs, 'dashboard-concepts/concept1-widget-catalog.js'), 'utf8');
const widgetKeyMatches = [...catalog.matchAll(/key:\s*'([^']+)'/g)].map((m) => m[1]);
if (widgetKeyMatches.length === 35) pass('widget-catalog-35', `count=${widgetKeyMatches.length}`);
else failMsg('widget-catalog-35', `expected 35 keys, got ${widgetKeyMatches.length}`);

const coreDash = [
  'concept1-carousel-data.js',
  'concept1-metrics.js',
  'concept1-row4-data.js',
  'concept1-kpi-reconciliation.js',
  'concept1-workspace.js',
].map((f) => join(labJs, 'dashboard-concepts', f));
const joined = coreDash.map((f) => readFileSync(f, 'utf8')).join('\n');
if (/getConnectedCatalogue\(getState\(\)\)/.test(joined)) pass('catalogue-access-getState');
else failMsg('catalogue-access-getState');
if (/obligations \|\| \[\]|cat\?\.obligations/.test(joined)) pass('obligations-empty-safe');
else failMsg('obligations-empty-safe');

const connectedWidgets = readFileSync(join(labJs, 'dashboard-concepts/concept1-connected-widgets.js'), 'utf8');
if (connectedWidgets.includes('reconciledNext7') && connectedWidgets.includes('collectComplianceDueDates')) {
  pass('compliance-deadlines-reconcile');
} else failMsg('compliance-deadlines-reconcile', 'missing actionsDueSoon bucket reconciliation');
{
  const themeFn = connectedWidgets.match(
    /export function regulatoryThemeCounts[\s\S]*?export function connectedAttentionHotspotsWeighted/,
  )?.[0];
  const connectedBranch = themeFn?.split('if (connected) {')[1]?.split('return [')[0] || '';
  if (connectedBranch && connectedBranch.includes('regulatoryThemes') && !connectedBranch.includes('p.topic')) {
    pass('emerging-themes-connected-metadata-only');
  } else failMsg('emerging-themes-connected-metadata-only');
}
if (connectedWidgets.includes('publicationJurisdictionLabel')) pass('jurisdiction-reference-mapping');
else failMsg('jurisdiction-reference-mapping');

const pubAnalytics = join(labJs, 'dashboard-concepts/concept1-publication-analytics.js');
if (statSync(pubAnalytics).isFile()) {
  const txt = readFileSync(pubAnalytics, 'utf8');
  if (txt.includes('buildPublicationTypeDoughnutSegments') && txt.includes('Other')) pass('publication-type-doughnut-module');
  else failMsg('publication-type-doughnut-module');
} else failMsg('publication-type-doughnut-module', 'missing concept1-publication-analytics.js');

const chartsSrc = readFileSync(join(labJs, 'dashboard-concepts/concept1-charts.js'), 'utf8');
if (chartsSrc.includes('ariaLabel') && !chartsSrc.includes('Obligation status doughnut')) pass('doughnut-aria-parameterised');
else failMsg('doughnut-aria-parameterised');

const result = {
  generatedAt: new Date().toISOString(),
  fail,
  pass: checks.filter((c) => c.ok).length,
  checks,
};
writeFileSync(join(outDir, 'LOCAL-REGRESSION.json'), JSON.stringify(result, null, 2));
console.log(`ri-ops-001-dashboard-connected-regression: ${fail ? 'FAIL' : 'PASS'} (${result.pass} checks)`);
process.exit(fail ? 1 : 0);