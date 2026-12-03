#!/usr/bin/env node
/**
 * Connected-mode six journeys (note/event/reminder × dashboard + dedicated calendar).
 * Authenticated User A; verifies UI save/edit/delete and tenant API persistence (not sessionStorage).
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
const TAG = `CAL-LIFE-${Date.now()}`;
const lab = `${base}/design-lab/regulatory-intelligence/index.html?v=${TAG}`;
const outDir = join(repo, 'docs/uat/evidence/ri-cal-staging-release-2026-12-03/calendar-connected-form-lifecycle');
mkdirSync(outDir, { recursive: true });

const checks = [];
const pass = (id, detail = '') => checks.push({ id, ok: true, detail });
const fail = (id, detail = '') => checks.push({ id, ok: false, detail });
const journeyIds = [];

async function click(loc) {
  await loc.scrollIntoViewIfNeeded();
  await loc.click({ timeout: 20000 });
}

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
    json = { raw: text.slice(0, 400) };
  }
  return { status: res.status(), json };
}

async function operationalManualEvents(page) {
  const { status, json } = await apiJson(page, 'GET', '/api/ri-lab/calendar?window=365&dataScope=operational');
  if (status !== 200) return [];
  return (json.events || []).filter(
    (e) => e.eventSource === 'manual' || String(e.id || '').startsWith('CAL-M-'),
  );
}

function findByTitle(events, title) {
  return events.filter((e) => String(e.title || '').includes(title));
}

async function openAddKind(page, root, kind) {
  await page.keyboard.press('Escape');
  await click(root.locator('[data-ri-cal-add-menu]').first());
  const menu = page.locator('.ri-cal-add-menu--portaled.is-open');
  await menu.waitFor({ state: 'visible', timeout: 12000 });
  await click(menu.locator(`[data-ri-cal-add-kind="${kind}"]`));
  return page.locator('dialog.ri-cal-modal[open]');
}

async function fillAndSave(page, dlg, fields, { expectFail = false } = {}) {
  for (const [sel, val] of Object.entries(fields)) {
    const input = dlg.locator(sel);
    if (await input.count()) await input.fill(val);
  }
  const waitSave = page
    .waitForResponse(
      (r) => r.url().includes('/api/ri-lab/calendar/events') && ['POST', 'PATCH'].includes(r.request().method()),
      { timeout: 25000 },
    )
    .catch(() => null);
  await click(dlg.locator('form button[type="submit"]').first());
  if (expectFail) {
    await page.waitForTimeout(800);
    const stillOpen = await dlg.isVisible();
    stillOpen ? pass('save_validation_blocks_empty', 'dialog stayed open') : fail('save_validation_blocks_empty', 'dialog closed');
    await page.keyboard.press('Escape');
    return null;
  }
  const res = await waitSave;
  await dlg.waitFor({ state: 'hidden', timeout: 25000 }).catch(() => {});
  if (!res) return { status: 0, json: {} };
  const json = await res.json().catch(() => ({}));
  return { status: res.status(), json, method: res.request().method() };
}

async function runJourney(page, { surface, rootSel, kind, pageHash, key }) {
  const title = `[${TAG}] ${key} create`;
  const edited = `[${TAG}] ${key} edited`;
  journeyIds.push({ key, title, edited });

  await page.goto(`${lab}${pageHash}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  let root = page.locator(rootSel).first();
  await root.waitFor({ state: 'visible', timeout: 120000 });
  await page.waitForResponse((r) => r.url().includes('/api/ri-lab/calendar') && r.status() === 200, { timeout: 45000 }).catch(() => {});
  await page.waitForTimeout(1200);

  const todayBtn =
    surface === 'dedicated'
      ? root.locator('[data-ri-reg-cal-today]').first()
      : root.locator('[data-c1-cal-today]').first();
  if (await todayBtn.count()) await click(todayBtn);
  await page.waitForTimeout(400);

  let iso =
    (surface === 'dedicated' ? await root.getAttribute('data-ri-reg-selected') : await root.getAttribute('data-c1-cal-selected')) ||
    new Date().toISOString().slice(0, 10);

  const dlg = await openAddKind(page, root, kind);
  const submitType = await dlg.locator('form button[type="submit"]').first().getAttribute('type');
  submitType === 'submit' ? pass(`${key}_save_type_submit`, submitType) : fail(`${key}_save_type_submit`, submitType || 'missing');

  const formSel =
    kind === 'note' ? '[data-ri-cal-note-form]' : kind === 'reminder' ? '[data-ri-cal-reminder-form]' : '[data-ri-cal-manual-form]';
  const fields = {
    [`${formSel} [name="title"]`]: title,
    [`${formSel} [name="event_date"]`]: iso,
    [`${formSel} [name="description"]`]: `Connected lifecycle ${key}`,
  };
  if (kind === 'note' && (await dlg.locator(`${formSel} [name="visibility"]`).count())) {
    await dlg.locator(`${formSel} [name="visibility"]`).selectOption('organisation');
  }
  if (kind === 'reminder' && (await dlg.locator(`${formSel} [name="event_time"]`).count())) {
    await dlg.locator(`${formSel} [name="event_time"]`).fill('09:30');
  }

  const createRes = await fillAndSave(page, dlg, fields);
  if (createRes?.status !== 201 || !createRes.json?.manualEvent?.id) {
    fail(`${key}_api_create`, `${createRes?.status} ${JSON.stringify(createRes?.json || {}).slice(0, 200)}`);
    return;
  }
  const manualId = createRes.json.manualEvent.id;
  pass(`${key}_api_create`, manualId);

  let events = await operationalManualEvents(page);
  const matches = findByTitle(events, title);
  if (matches.length !== 1) fail(`${key}_api_no_duplicate_create`, `count=${matches.length}`);
  else pass(`${key}_api_no_duplicate_create`, '1 row');
  const row = matches[0] || {};
  if (row.manualEventId !== manualId) fail(`${key}_api_id_match`, `${row.manualEventId} vs ${manualId}`);
  else pass(`${key}_api_id_match`, manualId);
  if (String(row.description || '').includes('Connected lifecycle')) pass(`${key}_field_description`, 'ok');
  else fail(`${key}_field_description`, String(row.description || ''));

  const detailIn = (r) => r.locator('[data-c1-cal-detail]').first();
  let detail = await detailIn(root).innerText();
  detail.includes(title) ? pass(`${key}_ui_create`, 'detail') : fail(`${key}_ui_create`, detail.slice(0, 120));

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  root = page.locator(rootSel).first();
  await root.waitFor({ state: 'visible', timeout: 90000 });
  await page.waitForResponse((r) => r.url().includes('/api/ri-lab/calendar') && r.status() === 200, { timeout: 45000 }).catch(() => {});
  if (await todayBtn.count()) await click(todayBtn);
  const cell = root.locator(`[data-c1-cal-day="${iso}"], [data-ri-reg-cal-day="${iso}"]`).first();
  if (await cell.count()) await click(cell);
  events = await operationalManualEvents(page);
  findByTitle(events, title).length === 1
    ? pass(`${key}_api_persist_refresh`, 'ok')
    : fail(`${key}_api_persist_refresh`, `count=${findByTitle(events, title).length}`);
  detail = await detailIn(root).innerText();
  detail.includes(title) ? pass(`${key}_ui_persist_refresh`, 'ok') : fail(`${key}_ui_persist_refresh`, detail.slice(0, 120));

  const rowUi = detailIn(root).locator(`[data-cal-detail-item]:has-text("${title}")`).first();
  const editBtn = rowUi.locator('[data-ri-cal-manual-edit]').first();
  if (!(await editBtn.count())) {
    fail(`${key}_edit_open`, 'no edit');
    return;
  }
  await click(editBtn);
  const editDlg = page.locator('dialog.ri-cal-modal[open]');
  await editDlg.waitFor({ state: 'visible', timeout: 15000 });

  const tomorrow = new Date(`${iso}T12:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 2);
  const iso2 = tomorrow.toISOString().slice(0, 10);
  await editDlg.locator('[name="title"]').fill(edited);
  await editDlg.locator('[name="description"]').fill(`Connected lifecycle ${key} — edited description`);
  await editDlg.locator('[name="event_date"]').fill(iso2);

  const patchRes = await fillAndSave(page, editDlg, {});
  if (patchRes?.status !== 200) fail(`${key}_api_patch`, `${patchRes?.status}`);
  else pass(`${key}_api_patch`, manualId);

  events = await operationalManualEvents(page);
  const afterEdit = findByTitle(events, edited);
  const dupEdit = findByTitle(events, title);
  if (afterEdit.length !== 1 || dupEdit.length > 0) {
    fail(`${key}_api_no_duplicate_edit`, `edited=${afterEdit.length} old=${dupEdit.length}`);
  } else {
    pass(`${key}_api_no_duplicate_edit`, 'single record updated');
  }
  if (afterEdit[0]?.manualEventId === manualId && afterEdit[0]?.date === iso2) pass(`${key}_api_reschedule`, iso2);
  else fail(`${key}_api_reschedule`, JSON.stringify(afterEdit[0] || {}));

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  root = page.locator(rootSel).first();
  const cell2 = root.locator(`[data-c1-cal-day="${iso2}"], [data-ri-reg-cal-day="${iso2}"]`).first();
  if (await cell2.count()) await click(cell2);
  detail = await detailIn(root).innerText();
  detail.includes(edited) ? pass(`${key}_ui_reschedule`, iso2) : fail(`${key}_ui_reschedule`, detail.slice(0, 120));

  page.once('dialog', (d) => d.accept());
  const delBtn = detailIn(root).locator(`[data-cal-detail-item]:has-text("${edited}") [data-ri-cal-manual-delete]`).first();
  if (!(await delBtn.count())) {
    fail(`${key}_delete`, 'no delete btn');
    return;
  }
  const waitDel = page
    .waitForResponse((r) => r.url().includes('/api/ri-lab/calendar/events/') && r.request().method() === 'DELETE', { timeout: 25000 })
    .catch(() => null);
  await click(delBtn);
  const delRes = await waitDel;
  delRes?.status() === 200 ? pass(`${key}_api_delete`, manualId) : fail(`${key}_api_delete`, String(delRes?.status() || 'no response'));

  events = await operationalManualEvents(page);
  findByTitle(events, edited).length === 0 ? pass(`${key}_api_deleted`, 'gone') : fail(`${key}_api_deleted`, 'still listed');
}

await runAs('A', async ({ page }) => {
  const writeProbe = await apiJson(page, 'POST', '/api/ri-lab/calendar/events', {
    title: `[${TAG}] probe`,
    event_date: new Date().toISOString().slice(0, 10),
    entry_kind: 'event',
    visibility: 'organisation',
  });
  if (writeProbe.status === 403 || writeProbe.status === 501) {
    fail('connected_writes', `${writeProbe.status} ${JSON.stringify(writeProbe.json)}`);
    throw new Error('Calendar writes not enabled on target');
  }
  pass('connected_writes', String(writeProbe.status));
  if (writeProbe.json?.manualEvent?.id) {
    await apiJson(page, 'DELETE', `/api/ri-lab/calendar/events/${writeProbe.json.manualEvent.id}`);
  }

  const journeys = [
    { surface: 'dashboard', rootSel: '[data-c1-cal-root]', pageHash: '#/dashboard', key: 'dashboard_note', kind: 'note' },
    { surface: 'dashboard', rootSel: '[data-c1-cal-root]', pageHash: '#/dashboard', key: 'dashboard_event', kind: 'event' },
    { surface: 'dashboard', rootSel: '[data-c1-cal-root]', pageHash: '#/dashboard', key: 'dashboard_reminder', kind: 'reminder' },
    { surface: 'dedicated', rootSel: '[data-ri-reg-calendar]', pageHash: '#/calendar', key: 'dedicated_note', kind: 'note' },
    { surface: 'dedicated', rootSel: '[data-ri-reg-calendar]', pageHash: '#/calendar', key: 'dedicated_event', kind: 'event' },
    { surface: 'dedicated', rootSel: '[data-ri-reg-calendar]', pageHash: '#/calendar', key: 'dedicated_reminder', kind: 'reminder' },
  ];

  for (const j of journeys) {
    try {
      await runJourney(page, j);
    } catch (e) {
      fail(`${j.key}_uncaught`, String(e?.message || e));
    }
  }

  await page.goto(`${lab}#/dashboard`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  const root = page.locator('[data-c1-cal-root]').first();
  await root.waitFor({ state: 'visible', timeout: 90000 });
  await click(root.locator('[data-ri-cal-add-menu]').first());
  const menu = page.locator('.ri-cal-add-menu--portaled.is-open');
  await menu.locator('[data-ri-cal-add-kind="note"]').click();
  const dlg = page.locator('dialog.ri-cal-modal[open]');
  await dlg.waitFor({ state: 'visible' });
  await fillAndSave(
    page,
    dlg,
    {
      '[data-ri-cal-note-form] [name="title"]': '',
      '[data-ri-cal-note-form] [name="event_date"]': new Date().toISOString().slice(0, 10),
    },
    { expectFail: true },
  );
});

const ok = checks.every((c) => c.ok);
const payload = {
  verifiedAt: new Date().toISOString(),
  base,
  tag: TAG,
  ok,
  checks,
  journeyIds,
};
writeFileSync(join(outDir, 'RESULT.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(ok ? 'hosted-calendar-connected-form-lifecycle: PASS' : 'hosted-calendar-connected-form-lifecycle: FAIL');
console.log(JSON.stringify(payload, null, 2));
process.exit(ok ? 0 : 1);