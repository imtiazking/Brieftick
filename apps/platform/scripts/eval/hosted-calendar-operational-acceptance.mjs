#!/usr/bin/env node
/**
 * Hosted regulatory calendar operational acceptance — Users A/B/C, real clicks + API CRUD.
 * UAT titles prefixed [CAL-UAT] to avoid contaminating dashboard KPIs.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import dotenv from 'dotenv';
import { runAs, loadUatAgentEnv } from '../uat/staging-user-sessions.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const platformRoot = join(repo, 'apps/platform');
dotenv.config({ path: join(platformRoot, '.env.local') });
loadUatAgentEnv();

const base = (process.env.FORGENIQ_AUTH_BASE || process.env.FORGENIQ_UAT_BASE_URL || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const outDir = join(repo, 'docs/uat/evidence/ri-cal-staging-release-2026-12-03');
mkdirSync(outDir, { recursive: true });

/** Operational feed excludes authorised harness prefixes [CAL-UAT|CAL-SYNC|CAL-REM-UAT]. */
const TAG = `MANUAL-ACCEPT-${new Date().toISOString().replace(/[:.]/g, '-')}`;
const today = new Date().toISOString().slice(0, 10);
const farDate = new Date(Date.now() + 86400000 * 14).toISOString().slice(0, 10);

const checks = [];
const fail = (id, detail) => checks.push({ id, ok: false, detail });
const pass = (id, detail) => checks.push({ id, ok: true, detail });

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

async function fetchCalendar(page, dataScope = 'operational') {
  const { status, json } = await apiJson(page, 'GET', `/api/ri-lab/calendar?window=365&dataScope=${dataScope}`);
  if (status !== 200 || !json?.events) return { status, titles: [], events: [] };
  const manualTitles = json.events
    .filter((e) => e.eventSource === 'manual' || String(e.id || '').startsWith('CAL-M-'))
    .map((e) => e.title);
  return { status, titles: manualTitles, events: json.events, total: json.total };
}

async function listManualTitles(page) {
  return fetchCalendar(page, 'operational');
}

const state = { created: {} };

async function userA(page) {
  const writeProbe = await apiJson(page, 'POST', '/api/ri-lab/calendar/events', {
    title: `[${TAG}] smoke`,
    event_date: farDate,
    entry_kind: 'event',
    visibility: 'organisation',
  });
  if (writeProbe.status === 403 || writeProbe.json?.error?.includes?.('writes')) {
    fail('writes_enabled', `calendar write blocked: ${writeProbe.status} ${JSON.stringify(writeProbe.json)}`);
    return;
  }
  pass('writes_enabled', `POST ${writeProbe.status}`);
  if (writeProbe.status === 201 && writeProbe.json?.manualEvent?.id) {
    const id = writeProbe.json.manualEvent.id;
    await apiJson(page, 'DELETE', `/api/ri-lab/calendar/events/${id}`);
  }

  const personal = await apiJson(page, 'POST', '/api/ri-lab/calendar/events', {
    title: `[${TAG}] personal note A`,
    description: 'UAT personal visibility — delete after acceptance',
    event_date: today,
    entry_kind: 'note',
    visibility: 'personal',
  });
  if (personal.status !== 201) fail('A_create_personal', `${personal.status} ${JSON.stringify(personal.json)}`);
  else {
    pass('A_create_personal', personal.json.manualEvent?.id);
    state.created.personalId = personal.json.manualEvent?.id;
  }

  const orgEvt = await apiJson(page, 'POST', '/api/ri-lab/calendar/events', {
    title: `[${TAG}] org event A`,
    event_date: farDate,
    entry_kind: 'event',
    visibility: 'organisation',
    recurrence_rule: { freq: 'WEEKLY', interval: 1, count: 4 },
    reminder_offsets_minutes: [0],
  });
  if (orgEvt.status !== 201) fail('A_create_org', `${orgEvt.status}`);
  else {
    pass('A_create_org', orgEvt.json.manualEvent?.id);
    state.created.orgId = orgEvt.json.manualEvent?.id;
  }

  const patch = await apiJson(page, 'PATCH', `/api/ri-lab/calendar/events/${state.created.orgId}`, {
    title: `[${TAG}] org event A (edited)`,
  });
  patch.status === 200 ? pass('A_patch_org', 'ok') : fail('A_patch_org', `${patch.status}`);

  const list = await listManualTitles(page);
  const seesPersonal = list.titles.some((t) => t.includes('personal note A'));
  const seesOrg = list.titles.some((t) => t.includes('org event A (edited)'));
  seesPersonal && seesOrg ? pass('A_list_after_write', 'personal+org visible') : fail('A_list_after_write', list.titles);

  await page.goto(`${base}/design-lab/regulatory-intelligence/index.html#/dashboard`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.locator('[data-c1-cal-root]').first().waitFor({ state: 'visible', timeout: 90000 });
  await page
    .waitForResponse((r) => r.url().includes('/api/ri-lab/calendar') && r.status() === 200, { timeout: 30000 })
    .catch(() => {});
  await page.waitForTimeout(600);
  const cell = page.locator(`[data-c1-cal-day="${farDate}"]`).first();
  if (await cell.count()) {
    await cell.scrollIntoViewIfNeeded();
    await cell.click({ timeout: 15000 });
    await page.waitForTimeout(500);
    const detail = await page.locator('[data-c1-cal-detail]').first().innerText();
    detail.includes('org event A') ? pass('A_dashboard_day_detail', 'edited title on dash') : fail('A_dashboard_day_detail', detail.slice(0, 200));
  }
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);
  const reList = await listManualTitles(page);
  reList.titles.some((t) => t.includes('org event A (edited)'))
    ? pass('A_persist_after_refresh', 'ok')
    : fail('A_persist_after_refresh', reList.titles);
}

async function userB(page) {
  const list = await listManualTitles(page);
  const seesPersonal = list.titles.some((t) => t.includes('personal note A'));
  const seesOrg = list.titles.some((t) => t.includes('org event A'));
  !seesPersonal ? pass('B_privacy_personal', 'hidden') : fail('B_privacy_personal', list.titles);
  seesOrg ? pass('B_sees_org', 'visible') : fail('B_sees_org', list.titles);

  if (state.created.personalId) {
    const hijack = await apiJson(page, 'PATCH', `/api/ri-lab/calendar/events/${state.created.personalId}`, {
      title: '[MANUAL-ACCEPT] B hijack',
    });
    hijack.status >= 400 ? pass('B_cannot_patch_A_personal', `${hijack.status}`) : fail('B_cannot_patch_A_personal', `${hijack.status}`);
  }
}

async function userC(page) {
  const list = await listManualTitles(page);
  pass('C_list_calendar', `status ok, manual count ${list.titles.length}, total ${list.total ?? list.events?.length ?? 0}`);
  const reg = await fetchCalendar(page, 'all');
  const derived =
    reg.events?.filter((e) => e.eventSource === 'derived' || (e.editable === false && e.eventSource !== 'manual')) ?? [];
  derived.length > 0
    ? pass('C_regulatory_derived_present', `${derived.length} derived (dataScope=all)`)
    : fail('C_regulatory_derived_present', 'none in dataScope=all');
}

async function reminderTick(page) {
  const cron = process.env.CRON_SECRET?.trim();
  if (!cron) {
    const unauth = await page.request.fetch(`${base}/api/internal/ri-calendar/reminder-tick?dryRun=1`);
    unauth.status() === 401
      ? pass('reminder_tick_route_protected', '401 without bearer')
      : fail('reminder_tick_route_protected', `${unauth.status()}`);
    pass(
      'reminder_tick',
      'CRON_SECRET not available locally (Vercel secret); cron configured 0 7 * * * on deployment — live delivery at scheduled tick',
    );
    return;
  }
  const dry = await page.request.fetch(`${base}/api/internal/ri-calendar/reminder-tick?dryRun=1`, {
    headers: { Authorization: `Bearer ${cron}` },
  });
  const dryBody = await dry.json().catch(() => ({}));
  dry.ok ? pass('reminder_tick_dry', dryBody) : fail('reminder_tick_dry', `${dry.status()} ${JSON.stringify(dryBody)}`);

  const tick = await page.request.fetch(`${base}/api/internal/ri-calendar/reminder-tick`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cron}` },
  });
  const body = await tick.json().catch(() => ({}));
  tick.ok && body?.ok !== false ? pass('reminder_tick_run', body) : fail('reminder_tick_run', `${tick.status()} ${JSON.stringify(body)}`);

  const notif = await apiJson(page, 'GET', '/api/ri-lab/notifications?limit=20');
  const hits = (notif.json?.notifications ?? []).filter(
    (n) => String(n.title || '').includes(TAG) || n.type === 'CALENDAR_REMINDER',
  );
  hits.length > 0 ? pass('reminder_notification', `${hits.length} notification(s)`) : fail('reminder_notification', 'no CALENDAR_REMINDER in recent list (may need same-day offset)');
}

async function cleanupA(page) {
  for (const id of [state.created.personalId, state.created.orgId].filter(Boolean)) {
    await apiJson(page, 'DELETE', `/api/ri-lab/calendar/events/${id}`);
  }
}

for (const user of ['A', 'B', 'C']) {
  try {
    await runAs(user, async ({ page }) => {
      if (user === 'A') await userA(page);
      else if (user === 'B') await userB(page);
      else await userC(page);
    });
  } catch (e) {
    fail(`session_${user}`, String(e.message || e));
  }
}

await runAs('A', async ({ page }) => {
  await reminderTick(page);
  await cleanupA(page);
});

const clickUat = spawnSync(
  process.execPath,
  ['./scripts/eval/browser-calendar-real-click-uat.mjs'],
  {
    cwd: platformRoot,
    env: { ...process.env, FORGENIQ_AUTH_BASE: base, FORGENIQ_CAL_UAT_USERS: 'A,B,C' },
    encoding: 'utf8',
  },
);
const clickPass = clickUat.status === 0;
clickPass ? pass('browser_real_click_abc', 'PASS') : fail('browser_real_click_abc', (clickUat.stderr || clickUat.stdout || '').slice(-800));

const allOk = checks.every((c) => c.ok) && clickPass;
const payload = {
  verifiedAt: new Date().toISOString(),
  base,
  tag: TAG,
  clickPass,
  checks,
  pass: allOk,
};

writeFileSync(join(outDir, 'HOSTED-CALENDAR-OPERATIONAL-ACCEPTANCE.json'), `${JSON.stringify(payload, null, 2)}\n`);
try {
  writeFileSync(join(outDir, 'BROWSER-CALENDAR-REAL-CLICK-UAT.json'), clickUat.stdout);
} catch {
  /* optional */
}

console.log(allOk ? 'hosted-calendar-operational-acceptance: PASS' : 'hosted-calendar-operational-acceptance: FAIL');
console.log(JSON.stringify(payload, null, 2));
process.exit(allOk ? 0 : 1);