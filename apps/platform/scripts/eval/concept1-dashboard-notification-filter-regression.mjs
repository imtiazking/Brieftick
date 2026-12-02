#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const lab = join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts');
const bell = readFileSync(join(lab, 'concept1-notifications-bell.js'), 'utf8');

const { isConfirmedUatNotification, isOperationalDashboardNotification } = await import(
  pathToFileURL(join(lab, 'concept1-operational-notifications.js')).href
);

let fail = 0;
const checks = [];
const pass = (id) => checks.push({ id, ok: true });
const failMsg = (id, detail = '') => {
  fail += 1;
  checks.push({ id, ok: false, detail });
};

const state = { connectedCatalogue: { watchlistMatches: [] } };

if (!bell.includes('isOperationalDashboardNotification(n, state)')) failMsg('bell-passes-state');
else pass('bell-passes-state');

if (bell.includes('/uat watchlist/i')) failMsg('no-message-regex-in-bell');
else pass('no-message-regex-in-bell');

const operationalNote = {
  id: 'n1',
  title: 'Watchlist — FCA policy',
  message: 'Operational publication matched',
  entityType: 'publication',
  entityId: 'pub-op-1',
};
if (isOperationalDashboardNotification(operationalNote, state)) pass('operational-watchlist-title-shown');
else failMsg('operational-watchlist-title-shown');

const uatNote = {
  id: 'n2',
  dataProvenance: 'uat_authorised',
  title: 'Test',
};
if (!isOperationalDashboardNotification(uatNote, state)) pass('provenance-uat-hidden');
else failMsg('provenance-uat-hidden');

const outDir = join(repo, 'docs/uat/evidence/wdg-def-dashboard-2026-12-02');
mkdirSync(outDir, { recursive: true });
writeFileSync(
  join(outDir, 'DASHBOARD-NOTIFICATION-FILTER-REGRESSION.json'),
  `${JSON.stringify({ generatedAt: new Date().toISOString(), pass: fail === 0, fail, checks }, null, 2)}\n`,
);
console.log(fail ? 'concept1-dashboard-notification-filter-regression: FAIL' : 'concept1-dashboard-notification-filter-regression: PASS');
process.exit(fail ? 1 : 0);