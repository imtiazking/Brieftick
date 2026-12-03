#!/usr/bin/env node
/**
 * Six user-facing journeys (note, event, reminder × dashboard + dedicated calendar).
 * Genuine clicks; verifies Save submits (type=submit) and full create→delete lifecycle in presentation mode.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const port = process.env.FORGENIQ_REVIEW_PORT || '3001';
const base = (process.env.FORGENIQ_LOCAL_REVIEW_ORIGIN || `http://127.0.0.1:${port}`).replace(/\/$/, '');
const lab = `${base}/design-lab/regulatory-intelligence/index.html?mode=presentation&v=cal-form-lifecycle-${Date.now()}`;
const outDir = join(repo, 'docs/uat/evidence/ri-cal-staging-release-2026-12-03/calendar-form-lifecycle-local');
mkdirSync(outDir, { recursive: true });

const checks = [];
const pass = (id, detail = '') => checks.push({ id, ok: true, detail });
const fail = (id, detail = '') => checks.push({ id, ok: false, detail });

async function click(loc) {
  await loc.scrollIntoViewIfNeeded();
  await loc.click({ timeout: 15000 });
}

async function openAddKind(page, root, kind) {
  await page.keyboard.press('Escape');
  await click(root.locator('[data-ri-cal-add-menu]').first());
  const menu = page.locator('.ri-cal-add-menu--portaled.is-open');
  await menu.waitFor({ state: 'visible', timeout: 8000 });
  await click(menu.locator(`[data-ri-cal-add-kind="${kind}"]`));
  return page.locator('dialog.ri-cal-modal[open]');
}

async function assertSaveIsSubmit(page, dlg) {
  const type = await dlg.locator('form .ri-ds-btn--primary').last().getAttribute('type');
  if (type === 'submit') pass('save_button_type_submit', type);
  else fail('save_button_type_submit', type || 'missing');
}

async function confirmCalendarDelete(page) {
  const dlg = page.locator('dialog.ri-cal-modal[data-ri-cal-delete-dialog][open]');
  await dlg.waitFor({ state: 'visible', timeout: 12000 });
  await click(dlg.locator('[data-ri-cal-delete-confirm]'));
  await dlg.waitFor({ state: 'hidden', timeout: 20000 });
}

async function fillAndSave(page, dlg, fields) {
  for (const [sel, val] of Object.entries(fields)) {
    const input = dlg.locator(sel);
    if (await input.count()) await input.fill(val);
  }
  await click(dlg.locator('form button[type="submit"]').first());
  await dlg.waitFor({ state: 'hidden', timeout: 20000 });
}

async function rapidSubmitCreatesOne(page, root, kind, title) {
  const dlg = await openAddKind(page, root, kind);
  const formSel =
    kind === 'note' ? '[data-ri-cal-note-form]' : kind === 'reminder' ? '[data-ri-cal-reminder-form]' : '[data-ri-cal-manual-form]';
  const iso = new Date().toISOString().slice(0, 10);
  await dlg.locator(`${formSel} [name="title"]`).fill(title);
  await dlg.locator(`${formSel} [name="event_date"]`).fill(iso);
  if (await dlg.locator(`${formSel} [name="description"]`).count()) {
    await dlg.locator(`${formSel} [name="description"]`).fill('Duplicate guard regression');
  }
  await page.evaluate((formAttr) => {
    const form = document.querySelector(`dialog.ri-cal-modal[open] ${formAttr}`);
    if (!form) return;
    for (let i = 0; i < 5; i += 1) {
      form.requestSubmit();
    }
  }, formSel);
  await dlg.waitFor({ state: 'hidden', timeout: 25000 });
  const count = await page.evaluate(
    (t) => {
      try {
        const rows = JSON.parse(sessionStorage.getItem('ri-cal-demo-manual-v1') || '[]');
        return rows.filter((r) => String(r.title) === t).length;
      } catch {
        return -1;
      }
    },
    title,
  );
  if (count === 1) pass(`${kind}_rapid_save_one_row`, String(count));
  else fail(`${kind}_rapid_save_one_row`, `count=${count}`);
}

async function runLifecycle(page, { surface, rootSel, kind, title, rescheduleTitle, pageHash }) {
  if (pageHash) await page.goto(`${lab}${pageHash}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  let root = page.locator(rootSel).first();
  await root.waitFor({ state: 'visible', timeout: 60000 });
  const detailIn = (r) => r.locator('[data-c1-cal-detail]').first();
  await page.waitForTimeout(1500);
  if (surface === 'dedicated') {
    const todayBtn = root.locator('[data-ri-reg-cal-today]').first();
    if (await todayBtn.count()) await click(todayBtn);
    await page.waitForTimeout(400);
  } else {
    const todayBtn = root.locator('[data-c1-cal-today]').first();
    if (await todayBtn.count()) await click(todayBtn);
    await page.waitForTimeout(400);
  }
  let iso =
    (surface === 'dedicated' ? await root.getAttribute('data-ri-reg-selected') : await root.getAttribute('data-c1-cal-selected')) ||
    (await root.getAttribute('data-c1-cal-today')) ||
    new Date().toISOString().slice(0, 10);

  const dlg = await openAddKind(page, root, kind);
  await assertSaveIsSubmit(page, dlg);

  const formSel =
    kind === 'note' ? '[data-ri-cal-note-form]' : kind === 'reminder' ? '[data-ri-cal-reminder-form]' : '[data-ri-cal-manual-form]';
  await fillAndSave(page, dlg, {
    [`${formSel} [name="title"]`]: title,
    [`${formSel} [name="event_date"]`]: iso,
    [`${formSel} [name="description"]`]: `Lifecycle ${surface} ${kind}`,
  });

  await page.waitForTimeout(600);
  let detail = await detailIn(root).innerText();
  if (!detail.includes(title)) {
    fail(`${surface}_${kind}_create`, detail.slice(0, 160));
    return;
  }
  pass(`${surface}_${kind}_create`, title);

  if (pageHash) await page.goto(`${lab}${pageHash}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  else await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  root = page.locator(rootSel).first();
  await root.waitFor({ state: 'visible', timeout: 90000 });
  await page.waitForTimeout(500);
  if (surface === 'dedicated') {
    const todayBtn = root.locator('[data-ri-reg-cal-today]').first();
    if (await todayBtn.count()) await click(todayBtn);
  } else {
    const todayBtn = root.locator('[data-c1-cal-today]').first();
    if (await todayBtn.count()) await click(todayBtn);
  }
  await page.waitForTimeout(400);
  iso =
    (surface === 'dedicated' ? await root.getAttribute('data-ri-reg-selected') : await root.getAttribute('data-c1-cal-selected')) ||
  iso;
  const cell2 = root.locator(`[data-c1-cal-day="${iso}"], [data-ri-reg-cal-day="${iso}"]`).first();
  if (await cell2.count()) await click(cell2);
  detail = await detailIn(root).innerText();
  detail.includes(title) ? pass(`${surface}_${kind}_persist_refresh`, 'ok') : fail(`${surface}_${kind}_persist_refresh`, detail.slice(0, 120));

  const row = detailIn(root).locator(`[data-cal-detail-item]:has-text("${title}")`).first();
  const editBtn = row.locator('[data-ri-cal-manual-edit]').first();
  if (!(await editBtn.count())) {
    fail(`${surface}_${kind}_edit_open`, 'no edit control on saved row');
    return;
  }
  try {
    await click(editBtn);
    const editDlg = page.locator('dialog.ri-cal-modal[open]');
    await editDlg.waitFor({ state: 'visible', timeout: 15000 });
  } catch (e) {
    fail(`${surface}_${kind}_edit_open`, e?.message || 'edit modal timeout');
    return;
  }
  const editDlg = page.locator('dialog.ri-cal-modal[open]');
  await editDlg.locator('[name="title"]').fill(rescheduleTitle);
  const tomorrow = new Date(`${iso}T12:00:00`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const iso2 = tomorrow.toISOString().slice(0, 10);
  await editDlg.locator('[name="event_date"]').fill(iso2);
  await click(editDlg.locator('button[type="submit"]').first());
  await editDlg.waitFor({ state: 'hidden', timeout: 20000 });
  await page.waitForTimeout(500);

  const cell3 = root.locator(`[data-c1-cal-day="${iso2}"], [data-ri-reg-cal-day="${iso2}"]`).first();
  if (await cell3.count()) await click(cell3);
  detail = await detailIn(root).innerText();
  detail.includes(rescheduleTitle)
    ? pass(`${surface}_${kind}_edit_reschedule`, iso2)
    : fail(`${surface}_${kind}_edit_reschedule`, detail.slice(0, 160));

  const delBtn = detailIn(root).locator(`[data-cal-detail-item]:has-text("${rescheduleTitle}") [data-ri-cal-manual-delete]`).first();
  if (await delBtn.count()) {
    await click(delBtn);
    await confirmCalendarDelete(page);
    await page.waitForTimeout(600);
    detail = await detailIn(root).innerText();
    !detail.includes(rescheduleTitle)
      ? pass(`${surface}_${kind}_delete`, 'removed')
      : fail(`${surface}_${kind}_delete`, detail.slice(0, 120));
  } else fail(`${surface}_${kind}_delete`, 'no delete');
}

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1360, height: 900 } });
const page = await context.newPage();
try {
  await page.goto(`${lab}#/dashboard-concepts/1`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  const dashRoot = page.locator('[data-c1-cal-root]').first();
  await dashRoot.waitFor({ state: 'visible', timeout: 60000 });
  await page.waitForTimeout(1200);
  for (const kind of ['note', 'event', 'reminder']) {
    const tag = Date.now();
    await rapidSubmitCreatesOne(page, dashRoot, kind, `RAPID-${kind}-${tag}`);
  }

  for (const kind of ['note', 'event', 'reminder']) {
    const tag = Date.now();
    await runLifecycle(page, {
      surface: 'dashboard',
      rootSel: '[data-c1-cal-root]',
      pageHash: '#/dashboard-concepts/1',
      kind,
      title: `DASH-${kind}-${tag}`,
      rescheduleTitle: `DASH-${kind}-${tag}-edited`,
    });
  }
  for (const kind of ['note', 'event', 'reminder']) {
    const tag = Date.now();
    await runLifecycle(page, {
      surface: 'dedicated',
      rootSel: '[data-ri-reg-calendar]',
      pageHash: '#/calendar',
      kind,
      title: `PAGE-${kind}-${tag}`,
      rescheduleTitle: `PAGE-${kind}-${tag}-edited`,
    });
  }
} finally {
  await browser.close();
}

const ok = checks.every((c) => c.ok);
const payload = { verifiedAt: new Date().toISOString(), base, ok, checks, outDir };
writeFileSync(join(outDir, 'RESULT.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(ok ? 'calendar-manual-form-lifecycle-local: PASS' : 'calendar-manual-form-lifecycle-local: FAIL');
console.log(JSON.stringify(payload, null, 2));
process.exit(ok ? 0 : 1);