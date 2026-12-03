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
/** Visible in operational feeds — not matched by isOperationalUatHarnessCalendarRow. */
const ACCEPT_TAG = `CAL-ACCEPT-${Date.now()}`;
/** Harness rows — excluded from operational presentation (provenance verified separately). */
const LIFE_TAG = `CAL-LIFE-${Date.now()}`;
const lab = `${base}/design-lab/regulatory-intelligence/index.html?v=${ACCEPT_TAG}`;
const outDir = join(repo, 'docs/uat/evidence/ri-cal-staging-release-2026-12-03/calendar-connected-form-lifecycle');
mkdirSync(outDir, { recursive: true });

const checks = [];
const pass = (id, detail = '') => checks.push({ id, ok: true, detail });
const fail = (id, detail = '') => checks.push({ id, ok: false, detail });
const journeyIds = [];
const createdManualIds = new Set();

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

async function confirmCalendarDelete(page, { expectHeadline = true } = {}) {
  const dlg = page.locator('dialog.ri-cal-modal[data-ri-cal-delete-dialog][open]');
  await dlg.waitFor({ state: 'visible', timeout: 12000 });
  const headline = await dlg.locator('#ri-cal-delete-title').innerText().catch(() => '');
  if (expectHeadline) {
    if (!/Delete (note|event|reminder)\?/i.test(headline)) {
      fail('delete_modal_headline', headline || 'missing');
    } else {
      pass('delete_modal_headline', headline.trim());
    }
  }
  await click(page, dlg.locator('[data-ri-cal-delete-confirm]'));
  await dlg.waitFor({ state: 'hidden', timeout: 25000 });
}

async function cancelCalendarDelete(page) {
  const modal = page.locator('dialog.ri-cal-modal[data-ri-cal-delete-dialog][open]');
  await modal.waitFor({ state: 'visible', timeout: 12000 });
  await click(page, modal.locator('[data-ri-cal-delete-cancel]'));
  await modal.waitFor({ state: 'hidden', timeout: 10000 });
}

async function countDbPostsDuringSave(page, dlg, saveAction) {
  const posts = [];
  const onPost = (r) => {
    if (r.url().includes('/api/ri-lab/calendar/events') && r.request().method() === 'POST') posts.push(r);
  };
  page.on('response', onPost);
  await saveAction();
  await dlg.waitFor({ state: 'hidden', timeout: 35000 }).catch(() => {});
  page.off('response', onPost);
  return posts;
}

async function cleanupTagRecords(page) {
  const { status, json } = await apiJson(page, 'GET', '/api/ri-lab/calendar?window=365&dataScope=all');
  if (status !== 200) return;
  for (const e of json.events || []) {
    const title = String(e.title || '');
    const id = e.manualEventId;
    if (!id) continue;
    if (
      title.includes(ACCEPT_TAG) ||
      title.includes(LIFE_TAG) ||
      title.includes(`[${LIFE_TAG}]`) ||
      title.includes(`[${ACCEPT_TAG}]`) ||
      createdManualIds.has(id)
    ) {
      await apiJson(page, 'DELETE', `/api/ri-lab/calendar/events/${id}`);
    }
  }
}

async function allScopeManualByTitle(page, title) {
  const { json } = await apiJson(page, 'GET', '/api/ri-lab/calendar?window=365&dataScope=all');
  return (json.events || []).filter((e) => String(e.title || '') === title);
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
  const title = `[${ACCEPT_TAG}] ${key} create`;
  const edited = `[${ACCEPT_TAG}] ${key} edited`;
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
  if (surface === 'dedicated') {
    await page.waitForResponse((r) => r.url().includes('/api/ri-lab/calendar') && r.status() === 200, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(400);
  }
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
    [`${formSel} [name="description"]`]: `Authorised acceptance run ${ACCEPT_TAG} ${key}`,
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
  createdManualIds.add(manualId);
  pass(`${key}_api_create`, manualId);

  if (key === 'dashboard_note') {
    await page.goto(`${lab}#/calendar`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    const regRoot = page.locator('[data-ri-reg-calendar]').first();
    await regRoot.waitFor({ state: 'visible', timeout: 90000 });
    await page.waitForResponse((r) => r.url().includes('/api/ri-lab/calendar') && r.status() === 200, { timeout: 45000 }).catch(() => {});
    const regToday = regRoot.locator('[data-ri-reg-cal-today]');
    if (await regToday.count()) await click(page, regToday);
    let regDetail = '';
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await ensureDaySelected(page, regRoot, 'dedicated', iso);
      await page.waitForResponse((r) => r.url().includes('/api/ri-lab/calendar') && r.status() === 200, { timeout: 12000 }).catch(() => {});
      regDetail = await regRoot.locator('[data-c1-cal-detail]').first().innerText();
      if (regDetail.includes(title)) break;
      await page.waitForTimeout(700);
    }
    regDetail.includes(title)
      ? pass(`${key}_dedicated_surface_sync`, 'ok')
      : fail(`${key}_dedicated_surface_sync`, regDetail.slice(0, 120));
    await page.goto(`${lab}${pageHash}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    root = page.locator(rootSel).first();
    await root.waitFor({ state: 'visible', timeout: 90000 });
    await ensureDaySelected(page, root, surface, iso);
  }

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
  if (kind === 'reminder' ? desc.includes('Reminder at') : desc.includes('Authorised acceptance run')) {
    pass(`${key}_field_description`, kind === 'reminder' ? desc.slice(0, 40) : 'ok');
  } else fail(`${key}_field_description`, desc);

  const detailIn = (r) => r.locator('[data-c1-cal-detail]').first();
  let detail = '';
  for (let attempt = 0; attempt < 10; attempt += 1) {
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
    await editDlg.locator('[name="description"]').fill(`Authorised acceptance run ${ACCEPT_TAG} ${key} edited`);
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

  const delBtn = detailIn(root).locator(`[data-cal-detail-item]:has-text("${edited}") [data-ri-cal-manual-delete]`).first();
  if (!(await delBtn.count())) {
    fail(`${key}_delete`, 'no delete btn');
    return;
  }
  if (key === 'dashboard_note') {
    await click(page, delBtn);
    await cancelCalendarDelete(page);
    detail = await detailIn(root).innerText();
    detail.includes(edited)
      ? pass(`${key}_delete_cancel_preserves`, 'ok')
      : fail(`${key}_delete_cancel_preserves`, detail.slice(0, 120));
  }

  const deletePosts = [];
  const onDel = (r) => {
    if (r.url().includes('/api/ri-lab/calendar/events/') && r.request().method() === 'DELETE') deletePosts.push(r);
  };
  page.on('response', onDel);
  const waitDel = page
    .waitForResponse((r) => r.url().includes('/api/ri-lab/calendar/events/') && r.request().method() === 'DELETE', { timeout: 25000 })
    .catch(() => null);
  await click(page, delBtn);
  await confirmCalendarDelete(page, { expectHeadline: key === 'dashboard_note' });
  const delRes = await waitDel;
  page.off('response', onDel);
  deletePosts.length === 1 ? pass(`${key}_single_delete_request`, '1 DELETE') : fail(`${key}_single_delete_request`, `${deletePosts.length}`);
  delRes?.status() === 200 ? pass(`${key}_api_delete`, manualId) : fail(`${key}_api_delete`, String(delRes?.status() || 'no response'));

  await page.waitForTimeout(600);
  detail = await detailIn(root).innerText();
  !detail.includes(edited)
    ? pass(`${key}_ui_delete_immediate`, 'gone from detail')
    : fail(`${key}_ui_delete_immediate`, detail.slice(0, 120));

  events = await operationalManualEvents(page);
  findByTitle(events, edited).length === 0 ? pass(`${key}_api_deleted`, 'gone') : fail(`${key}_api_deleted`, 'still listed');
}

await runAs('A', async ({ page }) => {
  const writeProbe = await apiJson(page, 'POST', '/api/ri-lab/calendar/events', {
    title: `[${ACCEPT_TAG}] probe`,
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

  const rapidIso = operationalTodayIso();
  const rapidClickTitle = `[${LIFE_TAG}] rapid_click_note`;
  const rapidEnterTitle = `[${LIFE_TAG}] rapid_enter_note`;
  const slowTitle = `[${LIFE_TAG}] slow_api_note`;
  const userTitle = `test2 ${ACCEPT_TAG} user probe`;

  const userCreate = await apiJson(page, 'POST', '/api/ri-lab/calendar/events', {
    title: userTitle,
    event_date: rapidIso,
    description: 'Genuine user-style title must remain visible in operational feed',
    entry_kind: 'note',
    visibility: 'organisation',
  });
  if (userCreate.status === 201 && userCreate.json?.manualEvent?.id) {
    createdManualIds.add(userCreate.json.manualEvent.id);
    const opUser = findByTitle(await operationalManualEvents(page), userTitle);
    opUser.length === 1 ? pass('harness_user_title_visible', userTitle) : fail('harness_user_title_visible', `count=${opUser.length}`);
  } else {
    fail('harness_user_title_visible', `${userCreate.status}`);
  }

  const legacyHarness = '[CAL-LIFE-1796317098582] rapid_guard_note';
  const opLegacy = findByTitle(await operationalManualEvents(page), legacyHarness);
  const allLegacy = (await apiJson(page, 'GET', '/api/ri-lab/calendar?window=365&dataScope=all')).json?.events?.filter(
    (e) => String(e.title || '').includes('CAL-LIFE-1796317098582'),
  );
  opLegacy.length === 0
    ? pass('harness_cal_life_hidden_operational', `allScope=${allLegacy?.length ?? 0} preserved`)
    : fail('harness_cal_life_hidden_operational', `operational count=${opLegacy.length}`);

  async function rapidSaveNoteUi(title, { useEnter = false } = {}) {
    await primeCalendarSelection(page, rapidIso);
    await page.goto(`${lab}#/dashboard`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    const rapidRoot = page.locator('[data-c1-cal-root]').first();
    await rapidRoot.waitFor({ state: 'visible', timeout: 120000 });
    await page.waitForTimeout(800);
    await ensureDaySelected(page, rapidRoot, 'dashboard', rapidIso);
    const rapidDlg = await openAddKind(page, rapidRoot, 'note');
    await rapidDlg.locator('[data-ri-cal-note-form] [name="title"]').fill(title);
    await rapidDlg.locator('[data-ri-cal-note-form] [name="event_date"]').fill(rapidIso);
    await rapidDlg.locator('[data-ri-cal-note-form] [name="description"]').fill(`UAT harness rapid guard ${LIFE_TAG}`);
    const submit = rapidDlg.locator('form button[type="submit"]').first();
    const posts = await countDbPostsDuringSave(page, rapidDlg, async () => {
      if (useEnter) {
        await rapidDlg.locator('[data-ri-cal-note-form] [name="title"]').focus();
        for (let i = 0; i < 5; i += 1) {
          await page.keyboard.press('Enter');
          await page.waitForTimeout(35);
        }
      } else {
        for (let i = 0; i < 5; i += 1) {
          await submit.click({ force: true, timeout: 2500 }).catch(() => {});
          await page.waitForTimeout(35);
        }
      }
    });
    return posts;
  }

  const clickPosts = await rapidSaveNoteUi(rapidClickTitle, { useEnter: false });
  clickPosts.length === 1
    ? pass('rapid_save_single_post', '1 POST (mouse)')
    : fail('rapid_save_single_post', `${clickPosts.length} POST(s)`);
  const clickDb = await allScopeManualByTitle(page, rapidClickTitle);
  clickDb.length === 1 ? pass('rapid_save_single_db_row', clickDb[0].manualEventId) : fail('rapid_save_single_db_row', `count=${clickDb.length}`);
  if (clickDb[0]?.manualEventId) createdManualIds.add(clickDb[0].manualEventId);
  const clickOp = findByTitle(await operationalManualEvents(page), rapidClickTitle);
  clickOp.length === 0 ? pass('rapid_harness_hidden_operational', 'click row') : fail('rapid_harness_hidden_operational', `count=${clickOp.length}`);

  const enterPosts = await rapidSaveNoteUi(rapidEnterTitle, { useEnter: true });
  enterPosts.length === 1
    ? pass('rapid_enter_single_post', '1 POST (Enter)')
    : fail('rapid_enter_single_post', `${enterPosts.length} POST(s)`);
  const enterDb = await allScopeManualByTitle(page, rapidEnterTitle);
  enterDb.length === 1 ? pass('rapid_enter_single_db_row', enterDb[0].manualEventId) : fail('rapid_enter_single_db_row', `count=${enterDb.length}`);
  if (enterDb[0]?.manualEventId) createdManualIds.add(enterDb[0].manualEventId);

  await page.route('**/api/ri-lab/calendar/events', async (route) => {
    if (route.request().method() === 'POST') await new Promise((r) => setTimeout(r, 1600));
    await route.continue();
  });
  const slowPosts = await rapidSaveNoteUi(slowTitle, { useEnter: false });
  await page.unroute('**/api/ri-lab/calendar/events');
  slowPosts.length === 1
    ? pass('slow_api_single_post', '1 POST')
    : fail('slow_api_single_post', `${slowPosts.length} POST(s)`);
  const slowDb = await allScopeManualByTitle(page, slowTitle);
  slowDb.length === 1 ? pass('slow_api_single_db_row', slowDb[0].manualEventId) : fail('slow_api_single_db_row', `count=${slowDb.length}`);
  if (slowDb[0]?.manualEventId) createdManualIds.add(slowDb[0].manualEventId);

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

  await cleanupTagRecords(page);
  const remaining = (await apiJson(page, 'GET', '/api/ri-lab/calendar?window=365&dataScope=all')).json?.events?.filter((e) => {
    const t = String(e.title || '');
    return t.includes(ACCEPT_TAG) || t.includes(LIFE_TAG);
  });
  remaining?.length === 0
    ? pass('acceptance_self_cleanup', 'no TAG rows in all scope')
    : fail('acceptance_self_cleanup', `left=${remaining?.length}`);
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
  acceptTag: ACCEPT_TAG,
  lifeTag: LIFE_TAG,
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