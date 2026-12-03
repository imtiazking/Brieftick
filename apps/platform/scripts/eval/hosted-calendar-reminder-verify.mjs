#!/usr/bin/env node
/**
 * Authorised reminder tick verification on candidate — requires CRON_SECRET via `vercel env run`.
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

const TAG = `CAL-REM-UAT-${new Date().toISOString().replace(/[:.]/g, '-')}`;
const today = new Date().toISOString().slice(0, 10);
const cron = process.env.CRON_SECRET?.trim();

const checks = [];
const pass = (id, detail) => checks.push({ id, ok: true, detail });
const fail = (id, detail) => checks.push({ id, ok: false, detail });

async function apiJson(page, method, path, body) {
  const res = await page.request.fetch(`${base}${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    data: body,
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text.slice(0, 500) };
  }
  return { status: res.status(), json };
}

let eventId = null;

if (!cron) {
  fail('cron_secret', 'CRON_SECRET missing — run via vercel env run');
} else {
  pass('cron_secret', 'present');
}

await runAs('A', async ({ page }) => {
  const created = await apiJson(page, 'POST', '/api/ri-lab/calendar/events', {
    title: `[${TAG}] reminder due today`,
    event_date: today,
    entry_kind: 'reminder',
    visibility: 'personal',
    reminder_offsets_minutes: [0],
  });
  if (created.status !== 201) fail('create_reminder_event', `${created.status}`);
  else {
    eventId = created.json?.manualEvent?.id;
    pass('create_reminder_event', eventId);
  }

  if (cron) {
    const dry = await page.request.fetch(`${base}/api/internal/ri-calendar/reminder-tick?dryRun=1`, {
      headers: { Authorization: `Bearer ${cron}` },
    });
    dry.ok ? pass('tick_dry', await dry.json()) : fail('tick_dry', `${dry.status()}`);

    const tick1 = await page.request.fetch(`${base}/api/internal/ri-calendar/reminder-tick`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cron}` },
    });
    const body1 = await tick1.json().catch(() => ({}));
    tick1.ok && body1?.ok !== false
      ? pass('tick_run_1', { notificationsSent: body1.notificationsSent, eventsScanned: body1.eventsScanned })
      : fail('tick_run_1', `${tick1.status()} ${JSON.stringify(body1)}`);

    const notif1 = await apiJson(page, 'GET', '/api/ri-lab/notifications?limit=30');
    const hits1 = (notif1.json?.notifications ?? []).filter(
      (n) => n.type === 'CALENDAR_REMINDER' && String(n.title || '').includes(TAG),
    );
    hits1.length === 1 ? pass('notification_delivery', hits1[0]?.id) : fail('notification_delivery', `count=${hits1.length}`);

    const tick2 = await page.request.fetch(`${base}/api/internal/ri-calendar/reminder-tick`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cron}` },
    });
    const body2 = await tick2.json().catch(() => ({}));
    tick2.ok ? pass('tick_run_2_dedup', body2) : fail('tick_run_2_dedup', `${tick2.status()}`);

    const notif2 = await apiJson(page, 'GET', '/api/ri-lab/notifications?limit=30');
    const hits2 = (notif2.json?.notifications ?? []).filter(
      (n) => n.type === 'CALENDAR_REMINDER' && String(n.title || '').includes(TAG),
    );
    hits2.length === 1 ? pass('deduplication', 'single notification after second tick') : fail('deduplication', `count=${hits2.length}`);
  }
});

await runAs('B', async ({ page }) => {
  const notif = await apiJson(page, 'GET', '/api/ri-lab/notifications?limit=30');
  const sees = (notif.json?.notifications ?? []).some((n) => String(n.title || '').includes(TAG));
  !sees ? pass('tenant_isolation_B', 'no A personal reminder') : fail('tenant_isolation_B', 'B saw A reminder');
});

await runAs('A', async ({ page }) => {
  if (eventId) await apiJson(page, 'DELETE', `/api/ri-lab/calendar/events/${eventId}`);
});

const payload = {
  verifiedAt: new Date().toISOString(),
  base,
  tag: TAG,
  schedulerNote:
    'Daily cron 07:00 UTC; offsetMinutes use whole-day steps (multiples of 1440). Same-day offset [0] fires on event date only when tick runs that calendar day.',
  checks,
  pass: checks.every((c) => c.ok),
};

writeFileSync(join(outDir, 'HOSTED-CALENDAR-REMINDER-VERIFY.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(payload.pass ? 'hosted-calendar-reminder-verify: PASS' : 'hosted-calendar-reminder-verify: FAIL');
console.log(JSON.stringify(payload, null, 2));
process.exit(payload.pass ? 0 : 1);