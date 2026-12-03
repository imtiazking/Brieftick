#!/usr/bin/env node
/**
 * Targeted hosted check — manual save on #/calendar visible on dashboard widget without full page reload.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { runAs, loadUatAgentEnv } from '../uat/staging-user-sessions.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const platformRoot = join(repo, 'apps/platform');
dotenv.config({ path: join(platformRoot, '.env.local') });
loadUatAgentEnv();

const base = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const outDir = join(repo, 'docs/uat/evidence/ri-cal-staging-release-2026-12-03');
mkdirSync(outDir, { recursive: true });

/** Avoid CAL-SYNC harness prefix in operational calendar feed. */
const TAG = `ACCEPT-SYNC-${Date.now()}`;
const today = new Date().toISOString().slice(0, 10);
const title = `[${TAG}] sync probe`;

let ok = false;
let detail = '';

await runAs('A', async ({ page }) => {
  await page.goto(`${base}/design-lab/regulatory-intelligence/index.html#/calendar`, {
    waitUntil: 'domcontentloaded',
    timeout: 120000,
  });
  await page.locator('[data-ri-reg-calendar]').first().waitFor({ state: 'visible', timeout: 90000 });
  await page.waitForResponse((r) => r.url().includes('/api/ri-lab/calendar') && r.status() === 200, { timeout: 90000 });

  const res = await page.request.post(`${base}/api/ri-lab/calendar/events`, {
    data: {
      title,
      event_date: today,
      entry_kind: 'event',
      visibility: 'organisation',
    },
    headers: { 'content-type': 'application/json' },
  });
  const body = await res.json();
  const id = body?.manualEvent?.id;

  await page.goto(`${base}/design-lab/regulatory-intelligence/index.html#/dashboard`, {
    waitUntil: 'domcontentloaded',
    timeout: 120000,
  });
  const dashRoot = page.locator('[data-c1-cal-root]').first();
  await dashRoot.waitFor({ state: 'visible', timeout: 90000 });
  await page
    .waitForResponse((r) => r.url().includes('/api/ri-lab/calendar') && r.status() === 200, { timeout: 30000 })
    .catch(() => {});
  const todayIso = (await dashRoot.getAttribute('data-c1-cal-today')) || today;
  const cell = dashRoot.locator(`[data-c1-cal-day="${todayIso}"]`).first();
  if (await cell.count()) {
    await cell.scrollIntoViewIfNeeded();
    await cell.click({ timeout: 15000 });
    await page.waitForTimeout(800);
  }
  const detailText = await page.locator('[data-c1-cal-detail]').first().innerText();
  ok = detailText.includes('sync probe');
  detail = ok ? 'dashboard detail shows new org event' : detailText.slice(0, 240);

  if (id) {
    await page.request.delete(`${base}/api/ri-lab/calendar/events/${id}`);
  }
});

const payload = { verifiedAt: new Date().toISOString(), base, tag: TAG, ok, detail };
writeFileSync(join(outDir, 'HOSTED-CALENDAR-DASHBOARD-SYNC-UAT.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(ok ? 'hosted-calendar-dashboard-sync-uat: PASS' : 'hosted-calendar-dashboard-sync-uat: FAIL', detail);
process.exit(ok ? 0 : 1);