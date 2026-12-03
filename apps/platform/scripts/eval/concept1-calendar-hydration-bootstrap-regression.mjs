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

const delegation = readFileSync(
  join(repo, 'design-lab/regulatory-intelligence/js/calendar-add-menu-delegation.js'),
  'utf8',
);
if (delegation.includes('ri-cal-add-menu--portaled')) pass('add_menu_portaled');
else failMsg('add_menu_portaled');
if (!delegation.includes('c1CalStoreSync')) pass('add_menu_no_store_sync');
else failMsg('add_menu_no_store_sync');

const modalShell = readFileSync(join(repo, 'design-lab/regulatory-intelligence/js/platform/calendar-modal-shell.js'), 'utf8');
if (modalShell.includes('openBodyCalendarDialog')) pass('modal_body_portal');
else failMsg('modal_body_portal');

const manualCal = readFileSync(join(repo, 'design-lab/regulatory-intelligence/js/platform/calendar-manual-events.js'), 'utf8');
if (/tplBtn\([^)]*Save[^)]*type:\s*'submit'/.test(manualCal)) pass('manual_form_save_submit_type');
else failMsg('manual_form_save_submit_type', 'Save must use tplBtn type submit, not attrs duplicate');
if (!manualCal.includes('type="button" type="submit"')) pass('manual_form_no_duplicate_button_type');
else failMsg('manual_form_no_duplicate_button_type');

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