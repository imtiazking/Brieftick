#!/usr/bin/env node
/**
 * Genuine pointer-click calendar UAT — no force clicks, no DOM .click() shortcuts.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { chromium } from 'playwright';
import { runAs } from '../uat/staging-user-sessions.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const platformRoot = join(repo, 'apps/platform');
dotenv.config({ path: join(platformRoot, '.env.local') });

const localReview = process.env.FORGENIQ_CAL_LOCAL_REVIEW === '1';
const base = (
  localReview
    ? process.env.FORGENIQ_LOCAL_REVIEW_ORIGIN || 'http://127.0.0.1:3000'
    : process.env.FORGENIQ_AUTH_BASE || process.env.FORGENIQ_UAT_BASE_URL || 'https://candidate-staging.forgeniq.com'
).replace(/\/$/, '');
const presentationQs = localReview ? '?mode=presentation&v=ri-review' : '';
const outDir = join(repo, 'docs/uat/evidence/ri-cal-enhancement-2026-12-03');
mkdirSync(outDir, { recursive: true });

const SELECT_KEY = 'ri-reg-cal-selected-iso';
const USERS = localReview
  ? ['local']
  : (process.env.FORGENIQ_CAL_UAT_USERS || 'A,B,C').split(',').map((s) => s.trim()).filter(Boolean);

async function realClickLocator(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  await locator.click({ timeout: 15_000 });
}

async function waitDashboardCal(page) {
  await page.goto(`${base}/design-lab/regulatory-intelligence/index.html${presentationQs}#/dashboard`, {
    waitUntil: 'domcontentloaded',
    timeout: 120000,
  });
  const root = page.locator('[data-c1-cal-root]').first();
  await root.waitFor({ state: 'visible', timeout: 90000 });
  await root.scrollIntoViewIfNeeded();
  return root;
}

function isoDayNum(iso) {
  return String(iso || '').slice(8, 10).replace(/^0/, '');
}

async function dashChecks(page, shots, user) {
  const root = await waitDashboardCal(page);
  const bound = (await root.getAttribute('data-c1-cal-bound')) === '1';
  const todayIso = await root.getAttribute('data-c1-cal-today');
  const ym = await root.getAttribute('data-c1-cal-ym');
  const picks = [];

  for (const dayNum of [3, 7, 15]) {
    const isoTry = `${ym}-${String(dayNum).padStart(2, '0')}`;
    const cell = root.locator(`[data-c1-cal-day="${isoTry}"]`).first();
    if (!(await cell.count())) continue;
    const iso = await cell.getAttribute('data-c1-cal-day');
    await realClickLocator(page, cell);
    await page.waitForTimeout(400);
    const selected = await root.getAttribute('data-c1-cal-selected');
    const gold = await cell.evaluate((el) => el.classList.contains('ri-dash-c1-cal__cell--selected'));
    const detail = await page.locator('[data-c1-cal-detail]').first().innerText();
    const headingOk = detail.includes(formatHeadingDate(iso)) || detail.includes(isoDayNum(iso));
    picks.push({ iso, selected, gold, headingOk });
    await page.screenshot({
      path: join(outDir, `${user}-dash-day-${dayNum}.png`),
      fullPage: false,
    });
    shots.push(`${user}-dash-day-${dayNum}.png`);
    if (selected !== iso || !gold || !headingOk) {
      return { pass: false, bound, picks, reason: 'dashboard_day_selection_failed', shots };
    }
  }

  const todayCell = root.locator(`[data-c1-cal-day="${todayIso}"]`).first();
  if (await todayCell.count()) {
    await realClickLocator(page, root.locator('[data-c1-cal-today]').first());
    await page.waitForTimeout(500);
    await realClickLocator(page, todayCell);
    await page.waitForTimeout(400);
    const selected = await root.getAttribute('data-c1-cal-selected');
    const gold = await todayCell.evaluate((el) => el.classList.contains('ri-dash-c1-cal__cell--selected'));
    picks.push({ todayIso, selected, gold });
    if (selected !== todayIso || !gold) {
      return { pass: false, bound, picks, reason: 'dashboard_today_failed', shots };
    }
  }

  const stored = await page.evaluate((k) => sessionStorage.getItem(k), SELECT_KEY);
  const addBtn = root.locator('[data-c1-cal-detail] [data-ri-cal-add-menu]').first();
  let dashAddMenu = { tested: false, menuOpen: false, note: false, event: false, reminder: false, noteDialog: false };
  if (await addBtn.count()) {
    dashAddMenu.tested = true;
    await realClickLocator(page, addBtn);
    await page.waitForTimeout(300);
    dashAddMenu.menuOpen = (await root.locator('.ri-cal-add-menu.is-open').count()) > 0;
    dashAddMenu.note = (await root.locator('.ri-cal-add-menu [data-ri-cal-add-kind="note"]').count()) > 0;
    dashAddMenu.event = (await root.locator('.ri-cal-add-menu [data-ri-cal-add-kind="event"]').count()) > 0;
    dashAddMenu.reminder = (await root.locator('.ri-cal-add-menu [data-ri-cal-add-kind="reminder"]').count()) > 0;
    if (dashAddMenu.menuOpen && dashAddMenu.note) {
      const noteItem = root.locator('.ri-cal-add-menu.is-open [data-ri-cal-add-kind="note"]').first();
      await realClickLocator(page, noteItem);
      const noteDlg = page.locator('[data-ri-cal-note-dialog]').first();
      await noteDlg.waitFor({ state: 'attached', timeout: 8000 });
      await page.waitForTimeout(300);
      dashAddMenu.noteDialog =
        (await page.locator('#ri-cal-note-title').count()) > 0 &&
        (await noteDlg.evaluate((el) => el.open === true || el.matches(':modal')));
      if (dashAddMenu.noteDialog) await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
    }
    await page.screenshot({ path: join(outDir, `${user}-dash-add-menu.png`) });
    shots.push(`${user}-dash-add-menu.png`);
    await page.mouse.click(12, 12);
    await page.waitForTimeout(200);
  }

  const dashPass =
    bound &&
    picks.length >= 3 &&
    picks.every((p) => p.gold && (p.selected || p.todayIso)) &&
    (!dashAddMenu.tested ||
      (dashAddMenu.menuOpen && dashAddMenu.note && dashAddMenu.event && dashAddMenu.reminder && dashAddMenu.noteDialog));
  return { pass: dashPass, bound, picks, dashAddMenu, storedIso: stored, shots };
}

function formatHeadingDate(iso) {
  if (!iso) return '';
  try {
    const d = new Date(`${iso}T12:00:00Z`);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  } catch {
    return '';
  }
}

async function fullPageChecks(page, expectedIso, shots, user) {
  await page.goto(`${base}/design-lab/regulatory-intelligence/index.html${presentationQs}#/calendar`, {
    waitUntil: 'domcontentloaded',
    timeout: 120000,
  });
  const root = page.locator('[data-ri-reg-calendar]').first();
  await root.waitFor({ state: 'visible', timeout: 60000 });
  const synced = await root.getAttribute('data-ri-reg-selected');
  const syncOk = !expectedIso || synced === expectedIso;
  const todayIso = await root.getAttribute('data-ri-reg-selected');

  const ym = (await root.getAttribute('data-ri-reg-ym')) || new Date().toISOString().slice(0, 7);
  const emptyIso = `${ym}-04`;
  const cell = root.locator(`[data-ri-reg-cal-day="${emptyIso}"]`).first();
  await cell.waitFor({ state: 'visible', timeout: 20000 });
  await realClickLocator(page, cell);
  await page.waitForTimeout(450);
  const afterEmpty = await root.getAttribute('data-ri-reg-selected');
  const emptyGold = await cell.evaluate((el) => el.classList.contains('ri-dash-c1-cal__cell--selected'));
  const detail = await page.locator('[data-ri-reg-cal-detail-host]').first().innerText();
  const headingOk = detail.includes(formatHeadingDate(emptyIso)) || detail.includes('4');

  const legendColors = await root.evaluate(() => {
    const tones = [...document.querySelectorAll('.ri-cal-legend .ri-cal-item-tone')];
    return tones.map((el) => getComputedStyle(el).backgroundColor);
  });
  const distinctLegend = new Set(legendColors).size >= 3;

  await page.screenshot({ path: join(outDir, `${user}-calendar-day-4.png`) });
  shots.push(`${user}-calendar-day-4.png`);

  const addBtn = root.locator('[data-c1-cal-detail] [data-ri-cal-add-menu]').first();
  let pageAddMenu = false;
  let pageReminderDialog = false;
  if (await addBtn.count()) {
    await realClickLocator(page, addBtn);
    await page.waitForTimeout(350);
    pageAddMenu =
      (await root.locator('.ri-cal-add-menu.is-open [data-ri-cal-add-kind="note"]').count()) > 0 &&
      (await root.locator('.ri-cal-add-menu.is-open [data-ri-cal-add-kind="event"]').count()) > 0 &&
      (await root.locator('.ri-cal-add-menu.is-open [data-ri-cal-add-kind="reminder"]').count()) > 0;
    const reminderItem = root.locator('.ri-cal-add-menu.is-open [data-ri-cal-add-kind="reminder"]').first();
    if (pageAddMenu && (await reminderItem.count())) {
      await realClickLocator(page, reminderItem);
      const remDlg = page.locator('[data-ri-cal-reminder-dialog]').first();
      await remDlg.waitFor({ state: 'attached', timeout: 8000 });
      await page.waitForTimeout(300);
      pageReminderDialog =
        (await page.locator('#ri-cal-reminder-title').count()) > 0 &&
        (await remDlg.evaluate((el) => el.open === true || el.matches(':modal')));
      if (pageReminderDialog) await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
    }
    await page.screenshot({ path: join(outDir, `${user}-calendar-add-menu.png`) });
    shots.push(`${user}-calendar-add-menu.png`);
  }

  const pass =
    syncOk &&
    afterEmpty === emptyIso &&
    emptyGold &&
    headingOk &&
    distinctLegend &&
    pageAddMenu &&
    pageReminderDialog;

  return {
    pass,
    syncOk,
    syncedIso: synced,
    expectedIso,
    emptyDateSelectable: afterEmpty === emptyIso && emptyGold,
    headingOk,
    distinctLegend,
    legendColors,
    pageAddMenu,
    pageReminderDialog,
    shots,
  };
}

const pageErrors = [];
const byUser = {};

async function runUser(user) {
  const shots = [];
  if (localReview) {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    await context.tracing.start({ screenshots: true, snapshots: true, sources: true });
    const page = await context.newPage();
    page.on('pageerror', (e) => pageErrors.push(`${user}: ${String(e.message || e)}`));
    try {
      const dashboard = await dashChecks(page, shots, user);
      const calendarPage = await fullPageChecks(page, dashboard.picks?.at(-1)?.selected || dashboard.picks?.[0]?.iso, shots, user);
      byUser[user] = { dashboard, calendarPage, shots };
      await context.tracing.stop({ path: join(outDir, `trace-${user}.zip`) });
    } finally {
      await browser.close();
    }
    return;
  }

  await runAs(user, async ({ page, context }) => {
    await context.tracing.start({ screenshots: true, snapshots: true, sources: true });
    page.on('pageerror', (e) => pageErrors.push(`${user}: ${String(e.message || e)}`));
    const dashboard = await dashChecks(page, shots, user);
    const calendarPage = await fullPageChecks(page, dashboard.picks?.at(-1)?.selected || dashboard.picks?.[0]?.iso, shots, user);
    byUser[user] = { dashboard, calendarPage, shots };
    await context.tracing.stop({ path: join(outDir, `trace-${user}.zip`) });
  });
}

for (const user of USERS) {
  try {
    await runUser(user);
  } catch (e) {
    byUser[user] = { error: String(e.message || e) };
    pageErrors.push(`${user}: ${e.message || e}`);
  }
}

const pass =
  USERS.every((u) => byUser[u]?.dashboard?.pass && byUser[u]?.calendarPage?.pass) && pageErrors.length === 0;

const payload = {
  verifiedAt: new Date().toISOString(),
  base,
  mode: localReview ? 'local_presentation' : 'authenticated_real_click',
  users: byUser,
  pageErrors,
  pass,
  persistenceNote:
    'Connected persistence requires approved staging migration 20261202160000_ri_manual_calendar_events.sql and scheduler configuration — not applied in this tranche.',
};

writeFileSync(join(outDir, 'BROWSER-CALENDAR-REAL-CLICK-UAT.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(pass ? 'browser-calendar-real-click-uat: PASS' : 'browser-calendar-real-click-uat: FAIL');
console.log(JSON.stringify(payload, null, 2));
process.exit(pass ? 0 : 1);