#!/usr/bin/env node
/**
 * P0 guard — Concept 1 calendar hydrate must not compete with connected catalogue bootstrap
 * (no eager refresh, no per-widget store subscriptions, no window=365 refresh URL).
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const paths = {
  labCal: join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts/concept1-calendar.js'),
  labCat: join(repo, 'design-lab/regulatory-intelligence/js/platform/connected-catalogue.js'),
  bundleCal: join(repo, 'apps/platform/design-lab-bundle/regulatory-intelligence/js/dashboard-concepts/concept1-calendar.js'),
  bundleCat: join(repo, 'apps/platform/design-lab-bundle/regulatory-intelligence/js/platform/connected-catalogue.js'),
};

const sources = Object.fromEntries(Object.entries(paths).map(([k, p]) => [k, readFileSync(p, 'utf8')]));

let fail = 0;
const checks = [];
const pass = (id, detail = '') => checks.push({ id, ok: true, detail });
const failMsg = (id, detail = '') => {
  fail += 1;
  checks.push({ id, ok: false, detail });
};

for (const label of ['labCal', 'bundleCal']) {
  const src = sources[label];
  const tag = label === 'labCal' ? 'design-lab' : 'bundle';

  if (!src.includes('c1CalStoreSync')) pass(`${tag}_no_c1CalStoreSync`);
  else failMsg(`${tag}_no_c1CalStoreSync`, 'per-widget store subscription marker present');

  if (!/import\s*\{[^}]*\bsubscribe\b/.test(src)) pass(`${tag}_no_subscribe_import`);
  else failMsg(`${tag}_no_subscribe_import`, 'subscribe import must not be used in calendar hydrate');

  if (!/if\s*\(\s*isConnectedBackendActive\s*\([^)]*\)\s*\)\s*\{\s*void\s+refreshConnectedDashboardCalendar/.test(src)) {
    pass(`${tag}_no_hydrate_eager_refresh`);
  } else failMsg(`${tag}_no_hydrate_eager_refresh`, 'hydrate must not call refreshConnectedDashboardCalendar on connect');

  if (src.includes('await refreshConnectedDashboardCalendar')) pass(`${tag}_refresh_on_reload_only`);
  else failMsg(`${tag}_refresh_on_reload_only`, 'expected refresh in reloadEvents after CRUD');
}

for (const label of ['labCat', 'bundleCat']) {
  const src = sources[label];
  const tag = label === 'labCat' ? 'design-lab' : 'bundle';
  const refreshBlock = src.match(/export async function refreshConnectedDashboardCalendar[\s\S]*?\n\}/)?.[0] || '';

  if (refreshBlock.includes("cat.status === 'loading'")) pass(`${tag}_refresh_skips_while_loading`);
  else failMsg(`${tag}_refresh_skips_while_loading`);

  if (refreshBlock.includes('/calendar?window=90&dataScope=operational')) pass(`${tag}_refresh_window_90`);
  else failMsg(`${tag}_refresh_window_90`, 'refresh must align with bootstrap window');

  if (!refreshBlock.includes('window=365')) pass(`${tag}_refresh_not_365`);
  else failMsg(`${tag}_refresh_not_365`, 'window=365 causes bootstrap contention');
}

if (sources.labCal === sources.bundleCal) pass('cal_lab_bundle_identical');
else failMsg('cal_lab_bundle_identical', 'run sync-design-lab-bundle.mjs');

if (sources.labCat === sources.bundleCat) pass('cat_lab_bundle_identical');
else failMsg('cat_lab_bundle_identical', 'run sync-design-lab-bundle.mjs');

const outDir = join(repo, 'docs/uat/evidence/ri-cal-staging-release-2026-12-03');
mkdirSync(outDir, { recursive: true });
const payload = { generatedAt: new Date().toISOString(), pass: fail === 0, fail, checks };
writeFileSync(join(outDir, 'CONCEPT1-CALENDAR-HYDRATION-BOOTSTRAP-REGRESSION.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(
  payload.pass
    ? 'concept1-calendar-hydration-bootstrap-regression: PASS'
    : 'concept1-calendar-hydration-bootstrap-regression: FAIL',
);
if (fail) console.log(JSON.stringify(checks.filter((c) => !c.ok), null, 2));
process.exit(fail ? 1 : 0);