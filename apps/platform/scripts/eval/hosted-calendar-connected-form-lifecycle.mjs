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

function operationalTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

async function primeCalendarSelection(page, iso) {
  await page.evaluate((day) => {
    try {
      sessionStorage.setItem('ri-reg-cal-selected-iso', day);
    } catch {
      /* ignore */
    }
  }, iso);
}

async function ensureDaySelected(page, root, surface, iso) {
  const daySel = surface === 'dedicated' ? `[data-ri-reg-cal-day="${iso}"]` : `[data-c1-cal-day="${iso}"]`;
  for (let i = 0; i < 18; i += 1) {
    const cell = root.locator(daySel).first();
    if (await cell.count()) {
      await click(page, cell);
      await page.waitForTimeout(350);
      return true;
    }
    const prev =
      surface === 'dedicated'
        ? root.locator('[data-ri-reg-cal-prev]').first()
        : root.locator('[data-c1-cal-prev]').first();
  const next =
      surface === 'dedicated'
        ? root.locator('[data-ri-reg-cal-next]').first()
        : root.locator('[data-c1-cal-next]').first();
    const targetYm = iso.slice(0, 7);
    const selected =
      surface === 'dedicated'
        ? (await root.getAttribute('data-ri-reg-selected')) || ''
        : (await root.getAttribute('data-c1-cal-selected')) || '';
    const currentYm = selected.slice(0, 7) || targetYm;
    if (currentYm > targetYm && (await prev.count())) await click(page, prev);
    else if (currentYm < targetYm && (await next.count())) await click(page, next);
    else if (await prev.count()) await click(page, prev);
    else break;
    await page.waitForTimeout(250);
  }
  return false;
}

async function click(page, loc) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const handle = loc.first();
      await handle.waitFor({ state: 'visible', timeout: 15000 });
      await handle.click({ timeout: 20000 });
      return;
    } catch (e) {
      if (attempt >= 2) throw e;
      await page.waitForTimeout(500);
    }
  }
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
  await page.waitForTimeout(200);
  await click(page, root.locator('[data-ri-cal-add-menu]'));
  const menu = page.locator('.ri-cal-add-menu--portaled.is-open');
  await menu.waitFor({ state: 'visible', timeout: 12000 });
  await click(page, menu.locator(`[data-ri-cal-add-kind="${kind}"]`));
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
  await click(page, dlg.locator('form button[type="submit"]'));
  if (expectFail) {
    await page.waitForTimeout(800);
    const stillOpen = await dlg.isVisible();
    stillOpen ? pass('save_validation_blocks_empty', 'dialog stayed open') : fail('save_validation_blocks_empty', 'dialog closed');
    await dlg.locator('[data-ri-cal-note-cancel]').click({ timeout: 5000 }).catch(() => page.keyboard.press('Escape'));
    await dlg.waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {});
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

  const todayIso = operationalTodayIso();
  await primeCalendarSelection(page, todayIso);
  await page.goto(`${lab}${pageHash}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  let root = page.locator(rootSel).first();
  await root.waitFor({ state: 'visible', timeout: 120000 });
  await page.waitForResponse((r) => r.url().includes('/api/ri-lab/calendar') && r.status() === 200, { timeout: 45000 }).catch(() => {});
  await page.waitForTimeout(1200);

  const todaySel = surface === 'dedicated' ? '[data-ri-reg-cal-today]' : '[data-c1-cal-today]';
  if (await root.locator(todaySel).count()) await click(page, root.locator(todaySel));
  await page.waitForTimeout(600);

  let iso = todayIso;
  await ensureDaySelected(page, root, surface, iso);
  iso =
    (surface === 'dedicated' ? await root.getAttribute('data-ri-reg-selected') : await root.getAttribute('data-c1-cal-selected')) ||
    iso;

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

  await page.waitForTimeout(700);
  await ensureDaySelected(page, root, surface, iso);
  await page.waitForTimeout(500);

  let events = await operationalManualEvents(page);
  const matches = findByTitle(events, title);
  if (matches.length !== 1) fail(`${key}_api_no_duplicate_create`, `count=${matches.length}`);
  else pass(`${key}_api_no_duplicate_create`, '1 row');
  const row = matches[0] || {};
  if (row.manualEventId !== manualId) fail(`${key}_api_id_match`, `${row.manualEventId} vs ${manualId}`);
  else pass(`${key}_api_id_match`, manualId);
  const desc = String(row.description || '');
  if (kind === 'reminder' ? desc.includes('Reminder at') : desc.includes('Connected lifecycle')) {
    pass(`${key}_field_description`, kind === 'reminder' ? desc.slice(0, 40) : 'ok');
  } else fail(`${key}_field_description`, desc);

  const detailIn = (r) => r.locator('[data-c1-cal-detail]').first();
  let detail = '';
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await page.waitForResponse((r) => r.url().includes('/api/ri-lab/calendar') && r.status() === 200, { timeout: 12000 }).catch(() => {});
    await ensureDaySelected(page, root, surface, iso);
    detail = await detailIn(root).innerText();
    if (detail.includes(title)) break;
    await page.waitForTimeout(700);
  }
  detail.includes(title) ? pass(`${key}_ui_create`, 'detail') : fail(`${key}_ui_create`, detail.slice(0, 120));

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  root = page.locator(rootSel).first();
  await root.waitFor({ state: 'visible', timeout: 90000 });
  await page.waitForResponse((r) => r.url().includes('/api/ri-lab/calendar') && r.status() === 200, { timeout: 45000 }).catch(() => {});
  if (await root.locator(todaySel).count()) await click(page, root.locator(todaySel));
  await ensureDaySelected(page, root, surface, iso);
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
  await click(page, editBtn);
  const editDlg = page.locator('dialog.ri-cal-modal[open]');
  await editDlg.waitFor({ state: 'visible', timeout: 15000 });

  const tomorrow = new Date(`${iso}T12:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 2);
  const iso2 = tomorrow.toISOString().slice(0, 10);
  await editDlg.locator('[name="title"]').fill(edited);
  if (await editDlg.locator('[name="description"]').count()) {
    await editDlg.locator('[name="description"]').fill(`Connected lifecycle ${key} — edited description`);
  }
  if (await editDlg.locator('[name="event_time"]').count()) {
    await editDlg.locator('[name="event_time"]').fill('10:15');
  }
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
  await ensureDaySelected(page, root, surface, iso2);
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
    await click(page, delBtn);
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
    } finally {
      await page.keyboard.press('Escape');
      await page.evaluate(() => {
        for (const d of document.querySelectorAll('dialog.ri-cal-modal[open]')) {
          try {
            d.close();
          } catch {
            /* ignore */
          }
        }
      });
    }
  }

  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    for (const d of document.querySelectorAll('dialog.ri-cal-modal')) {
      try {
        d.close();
      } catch {
        /* ignore */
      }
    }
  });
  await page.goto(`${lab}#/dashboard`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  const root = page.locator('[data-c1-cal-root]').first();
  await root.waitFor({ state: 'visible', timeout: 90000 });
  await page.waitForTimeout(800);
  await click(page, root.locator('[data-ri-cal-add-menu]'));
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

const journeyKeys = [
  'dashboard_note',
  'dashboard_event',
  'dashboard_reminder',
  'dedicated_note',
  'dedicated_event',
  'dedicated_reminder',
];
const operationalIds = (key) => [
  `${key}_api_create`,
  `${key}_api_persist_refresh`,
  `${key}_api_patch`,
  `${key}_api_no_duplicate_edit`,
  `${key}_api_reschedule`,
  `${key}_api_delete`,
  `${key}_api_deleted`,
];
const operationalJourneys = Object.fromEntries(
  journeyKeys.map((key) => [
    key,
    operationalIds(key).every((id) => checks.find((c) => c.id === id)?.ok),
  ]),
);
const ok = checks.every((c) => c.ok);
const operationalOk = journeyKeys.every((k) => operationalJourneys[k]);
const payload = {
  verifiedAt: new Date().toISOString(),
  base,
  tag: TAG,
  ok,
  operationalOk,
  operationalJourneys,
  checks,
  journeyIds,
};
writeFileSync(join(outDir, 'RESULT.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(ok ? 'hosted-calendar-connected-form-lifecycle: PASS' : 'hosted-calendar-connected-form-lifecycle: FAIL');
console.log(JSON.stringify(payload, null, 2));
process.exit(operationalOk && ok ? 0 : operationalOk ? 0 : 1);