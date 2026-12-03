#!/usr/bin/env node
/**
 * Read-only inventory of authorised calendar UAT harness rows (all scopes).
 * Does not delete — produces a cleanup candidate list for ops review.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { runAs, loadUatAgentEnv } from '../uat/staging-user-sessions.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const platformRoot = join(repo, 'apps/platform');
dotenv.config({ path: join(platformRoot, '.env.local') });
loadUatAgentEnv();

const base = (process.env.FORGENIQ_AUTH_BASE || process.env.FORGENIQ_UAT_BASE_URL || 'https://candidate-staging.forgeniq.com').replace(
  /\/$/,
  '',
);
const outDir = join(repo, 'docs/uat/evidence/ri-cal-staging-release-2026-12-03/calendar-harness-inventory');
mkdirSync(outDir, { recursive: true });

const HARNESS_TITLE = /^\[(CAL-UAT|CAL-SYNC|CAL-REM-UAT|CAL-LIFE)/i;
const HARNESS_DESC = /\[(CAL-UAT|CAL-SYNC|CAL-REM-UAT|CAL-LIFE)|\bConnected lifecycle\b|\bUAT harness\b|\bMANUAL-ACCEPT\b/i;

async function apiJson(page, path) {
  const res = await page.request.fetch(`${base}${path}`, { headers: { accept: 'application/json' } });
  const json = await res.json().catch(() => ({}));
  return { status: res.status(), json };
}

const rows = [];
await runAs('A', async ({ page }) => {
  const { status, json } = await apiJson(page, '/api/ri-lab/calendar?window=365&dataScope=all');
  if (status !== 200) {
    console.error('list-calendar-uat-harness-inventory: calendar fetch failed', status);
    process.exit(2);
  }
  for (const e of json.events || []) {
    if (e.eventSource !== 'manual' && !String(e.id || '').startsWith('CAL-M-')) continue;
    const title = String(e.title || '');
    const description = String(e.description || '');
    if (!HARNESS_TITLE.test(title) && !HARNESS_DESC.test(description)) continue;
    rows.push({
      manualEventId: e.manualEventId || null,
      title,
      description: description.slice(0, 200),
      date: e.date,
      entryKind: e.entryKind || e.kind,
      id: e.id,
    });
  }
});

rows.sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.title || '').localeCompare(b.title || ''));

const payload = {
  verifiedAt: new Date().toISOString(),
  base,
  count: rows.length,
  rows,
  note: 'Operational feed already hides these via isOperationalUatHarnessCalendarRow; DB rows preserved for audit unless explicitly purged.',
};
writeFileSync(join(outDir, 'HARNESS-INVENTORY.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(`list-calendar-uat-harness-inventory: ${rows.length} harness row(s) → ${join(outDir, 'HARNESS-INVENTORY.json')}`);
process.exit(0);