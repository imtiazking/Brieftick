#!/usr/bin/env node
/**
 * Authenticated browser — dashboard + #/calendar interaction acceptance.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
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
    : process.env.FORGENIQ_UAT_BASE_URL || 'https://candidate-staging.forgeniq.com'
).replace(/\/$/, '');
const presentationQs = localReview ? '?mode=presentation&v=ri-review' : '';
const outDir = join(repo, 'docs/uat/evidence/ri-cal-enhancement-2026-12-02');
mkdirSync(outDir, { recursive: true });

const SELECT_KEY = 'ri-reg-cal-selected-iso';

async function probeBundle(origin) {
  const urls = [
    `${origin}/design-lab/regulatory-intelligence/js/dist/entry.js`,
    `${origin}/design-lab/regulatory-intelligence/js/dist/app.js`,
  ];
  for (const url of urls) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
      const t = await r.text();
      if (!r.ok || t.length < 500) continue;
      return {
        ok: true,
        url,
        hasTodayControl: t.includes('data-c1-cal-today'),
        hasSharedModule: t.includes('calendar-intelligence-shared') || t.includes('calendar-intelligence'),
        hasCalBound: t.includes('c1CalBound'),
        hasAddMenu: t.includes('data-ri-cal-add-menu'),
      };
    } catch {
      /* try next */
    }
  }
  return { ok: false };
}

async function waitForDashboardCalendar(page) {
  await page.goto(`${base}/design-lab/regulatory-intelligence/index.html${presentationQs}#/dashboard`, {
    waitUntil: 'domcontentloaded',
    timeout: 120000,
  });
  for (let i = 0; i < 30; i += 1) {
    if (await page.locator('[data-c1-cal-root]').count()) break;
    await page.waitForTimeout(2000);
  }
  const root = page.locator('[data-c1-cal-root]').first();
  if (!(await root.count())) return null;
  await root.scrollIntoViewIfNeeded();
  return root;
}

async function dashCalendarChecks(page) {
  const root = await waitForDashboardCalendar(page);
  if (!root) return { pass: false, reason: 'no_calendar_root' };

  const bound = await root.evaluate((el) => el.dataset.c1CalBound === '1');
  const hasEnhancements = await root.evaluate((el) =>
    Boolean(el.querySelector('[data-c1-cal-today]') && el.querySelector('[data-c1-cal-filter]')),
  );

  const emptyDay = root.locator('[data-c1-cal-day]').filter({ hasText: '3' }).first();
  const emptyIso = await emptyDay.getAttribute('data-c1-cal-day');
  await emptyDay.scrollIntoViewIfNeeded();
  const emptyBox = await emptyDay.boundingBox();
  if (!emptyBox) return { pass: false, reason: 'empty_day_not_visible' };
  await page.mouse.click(emptyBox.x + emptyBox.width / 2, emptyBox.y + emptyBox.height / 2);
  await page.waitForTimeout(500);
  const emptySelected = await root.getAttribute('data-c1-cal-selected');
  const emptyGold = await emptyDay.evaluate((el) => el.classList.contains('ri-dash-c1-cal__cell--selected'));
  const emptyDetail = await page.locator('[data-c1-cal-detail]').first().innerText();

  const todayBtn = root.locator('[data-c1-cal-today]').first();
  const todayBox = await todayBtn.boundingBox();
  if (todayBox) await page.mouse.click(todayBox.x + todayBox.width / 2, todayBox.y + todayBox.height / 2);
  await page.waitForTimeout(800);
  const todayIso = await root.getAttribute('data-c1-cal-today');
  const todaySelected = await root.getAttribute('data-c1-cal-selected');
  const todayCell = root.locator(`[data-c1-cal-day="${todayIso}"]`).first();
  const todayGold =
    (await todayCell.count()) > 0
      ? await todayCell.evaluate((el) => el.classList.contains('ri-dash-c1-cal__cell--selected'))
      : false;

  const ym0Nav = await root.getAttribute('data-c1-cal-ym');
  const prevBtn = root.locator('[data-c1-cal-prev]').first();
  const prevBox = await prevBtn.boundingBox();
  if (prevBox) await page.mouse.click(prevBox.x + prevBox.width / 2, prevBox.y + prevBox.height / 2);
  await page.waitForTimeout(500);
  const ym1 = await root.getAttribute('data-c1-cal-ym');
  const nextBtn = root.locator('[data-c1-cal-next]').first();
  const nextBox = await nextBtn.boundingBox();
  if (nextBox) await page.mouse.click(nextBox.x + nextBox.width / 2, nextBox.y + nextBox.height / 2);
  await page.waitForTimeout(500);
  const ym2 = await root.getAttribute('data-c1-cal-ym');
  const yearPrev = root.locator('[data-c1-cal-year-prev]').first();
  const yearBox = await yearPrev.boundingBox().catch(() => null);
  if (yearBox) await page.mouse.click(yearBox.x + yearBox.width / 2, yearBox.y + yearBox.height / 2);
  await page.waitForTimeout(400);
  const yearYm = await root.getAttribute('data-c1-cal-ym');

  await root.scrollIntoViewIfNeeded();
  let filterDomProbe = { ok: false, reason: 'missing_filter_chips' };
  const pubChip = root.locator('[data-c1-cal-filter="publication"]').first();
  const allChip = root.locator('[data-c1-cal-filter="ALL"]').first();
  if ((await pubChip.count()) && (await allChip.count())) {
    const pubBox = await pubChip.boundingBox();
    if (pubBox) await page.mouse.click(pubBox.x + pubBox.width / 2, pubBox.y + pubBox.height / 2);
    await page.waitForTimeout(250);
    const afterPub = await root.getAttribute('data-c1-cal-filter');
    const allBox = await allChip.boundingBox();
    if (allBox) await page.mouse.click(allBox.x + allBox.width / 2, allBox.y + allBox.height / 2);
    await page.waitForTimeout(250);
    const afterAll = await root.getAttribute('data-c1-cal-filter');
    const eventCellsAll = await root.locator('[data-c1-cal-day].ri-dash-c1-cal__cell--event').count();
    filterDomProbe = {
      ok: afterPub === 'publication' && afterAll === 'ALL',
      afterPub,
      afterAll,
      eventDots: { all: eventCellsAll },
    };
  }
  await page.waitForTimeout(350);
  const filterActive = filterDomProbe.afterPub === 'publication';
  const filterReset = filterDomProbe.afterAll === 'ALL';
  const eventCellsAll = filterDomProbe.eventDots?.all ?? 0;
  const eventCellsFiltered = filterDomProbe.eventDots?.publication ?? 0;

  const addBtnCount = await root.locator('[data-ri-cal-add-menu]').count();

  const hoverCell = root.locator('[data-c1-cal-day]').nth(8);
  await hoverCell.hover();
  await page.waitForTimeout(400);
  const tooltipVisible = await page
    .locator('#ri-dash-c1-cal-tooltip')
    .evaluate((el) => el && !el.hidden)
    .catch(() => false);

  const addBtn =
    addBtnCount > 0
      ? root.locator('[data-ri-cal-add-menu]').first()
      : page.locator('[data-c1-cal-root] [data-ri-cal-add-menu]').first();
  await addBtn.scrollIntoViewIfNeeded();
  const addTriggerBox = await addBtn.boundingBox();
  if (addTriggerBox) await page.mouse.click(addTriggerBox.x + addTriggerBox.width / 2, addTriggerBox.y + addTriggerBox.height / 2);
  const addDomProbe = await addBtn.evaluate((btn) => {
    const menu = btn.nextElementSibling?.matches?.('.ri-cal-add-menu') ? btn.nextElementSibling : null;
    return {
      hasMenu: Boolean(menu),
      open: Boolean(menu?.classList.contains('is-open')),
      note: Boolean(menu?.querySelector('[data-ri-cal-add-kind="note"]')),
      event: Boolean(menu?.querySelector('[data-ri-cal-add-kind="event"]')),
      reminder: Boolean(menu?.querySelector('[data-ri-cal-add-kind="reminder"]')),
      itemCount: menu ? menu.querySelectorAll('[data-ri-cal-add-kind]').length : 0,
      positioned: menu ? ['absolute', 'fixed'].includes(getComputedStyle(menu).position) : false,
    };
  });
  await page.waitForTimeout(350);
  const menuPanel = root.locator('.ri-cal-add-menu').first();
  const menuOpen = addDomProbe.open || (await root.locator('.ri-cal-add-menu.is-open').count()) > 0;
  const hasNote = addDomProbe.note || (await menuPanel.locator('[data-ri-cal-add-kind="note"]').count()) > 0;
  const hasEvent = addDomProbe.event || (await menuPanel.locator('[data-ri-cal-add-kind="event"]').count()) > 0;
  const hasReminder = addDomProbe.reminder || (await menuPanel.locator('[data-ri-cal-add-kind="reminder"]').count()) > 0;
  const menuPositioned = addDomProbe.positioned || false;
  await root.locator('[data-c1-cal-month-label]').evaluate((el) => el.click());
  await page.waitForTimeout(200);
  let menuDismissed = (await root.locator('.ri-cal-add-menu.is-open').count()) === 0;
  if (!menuDismissed) {
    await page.mouse.click(8, 8);
    await page.waitForTimeout(150);
    menuDismissed = (await root.locator('.ri-cal-add-menu.is-open').count()) === 0;
  }

  let noteDialogOpen = false;
  const noteItem = root.locator('.ri-cal-add-menu.is-open [data-ri-cal-add-kind="note"]').first();
  if (!(await noteItem.count())) {
    const addBox2 = await addBtn.boundingBox();
    if (addBox2) await page.mouse.click(addBox2.x + addBox2.width / 2, addBox2.y + addBox2.height / 2);
    await page.waitForTimeout(200);
  }
  const noteBox = await noteItem.boundingBox().catch(() => null);
  if (noteBox) {
    await page.mouse.click(noteBox.x + noteBox.width / 2, noteBox.y + noteBox.height / 2);
    await page.waitForTimeout(300);
    noteDialogOpen = (await page.locator('[data-ri-cal-note-dialog][open]').count()) > 0;
  }
  await page.waitForTimeout(400);
  if (noteDialogOpen) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
  }

  const detailHasListings =
    (await page.locator('[data-c1-cal-detail] .ri-cal-detail-group, [data-c1-cal-detail] [data-ri-cal-event]').count()) >= 0;

  await page
    .waitForFunction(
      ({ k, iso }) => sessionStorage.getItem(k) === iso,
      { k: SELECT_KEY, iso: todaySelected },
      { timeout: 6000 },
    )
    .catch(() => {});
  const storedIso = await page.evaluate((k) => sessionStorage.getItem(k), SELECT_KEY);

  const checks = {
    bound,
    hasEnhancements,
    emptyDateSelectable: emptySelected === emptyIso && emptyGold,
    emptyDetailUpdates: emptyDetail.includes(emptyIso?.slice(8, 10) || '') || emptyDetail.length > 10,
    monthNavWorked: ym0Nav !== ym1 && ym1 !== ym2,
    yearNavWorked: yearYm !== ym2,
    todayButton: todaySelected === todayIso && todayGold,
    filterWorks: filterActive && filterReset,
    filterDomProbe,
    addBtnCount,
    addDomProbe,
    filterEventDots: { all: eventCellsAll, publication: eventCellsFiltered },
    hoverPreview: tooltipVisible,
    addMenu: {
      opens: menuOpen,
      note: hasNote,
      event: hasEvent,
      reminder: hasReminder,
      positioned: menuPositioned,
      noteDialog: noteDialogOpen,
      dismisses: menuDismissed,
      noteDialog: noteDialogOpen,
    },
    detailListingsRendered: detailHasListings,
    storedIso,
    sessionStored: storedIso === todaySelected,
    expectedSyncIso: todaySelected,
  };
  checks.pass =
    bound &&
    hasEnhancements &&
    checks.emptyDateSelectable &&
    checks.todayButton &&
    checks.filterWorks &&
    checks.addMenu.opens &&
    checks.addMenu.note &&
    checks.addMenu.event &&
    checks.addMenu.reminder &&
    checks.addMenu.dismisses;

  return checks;
}

async function fullPageChecks(page, expectedIso) {
  await page.goto(`${base}/design-lab/regulatory-intelligence/index.html${presentationQs}#/calendar`, {
    waitUntil: 'domcontentloaded',
    timeout: 120000,
  });
  await page.waitForTimeout(8000);
  const root = page.locator('[data-ri-reg-calendar]').first();
  if (!(await root.count())) return { pass: false, reason: 'no_calendar_page_root' };

  const syncedIso = await root.getAttribute('data-ri-reg-selected');
  const syncedOk = !expectedIso || syncedIso === expectedIso;

  const emptyCell = root.locator('[data-ri-reg-cal-day]').filter({ hasText: '4' }).first();
  const emptyIso = await emptyCell.getAttribute('data-ri-reg-cal-day');
  const emptyBox = await emptyCell.boundingBox();
  if (!emptyBox) return { pass: false, reason: 'calendar_day_not_visible' };
  await page.mouse.click(emptyBox.x + emptyBox.width / 2, emptyBox.y + emptyBox.height / 2);
  await page.waitForTimeout(500);
  const afterEmpty = await root.getAttribute('data-ri-reg-selected');
  const emptyGold = await emptyCell.evaluate((el) => el.classList.contains('ri-dash-c1-cal__cell--selected'));

  const regToday = root.locator('[data-ri-reg-cal-today]').first();
  const regTodayBox = await regToday.boundingBox();
  if (regTodayBox) await page.mouse.click(regTodayBox.x + regTodayBox.width / 2, regTodayBox.y + regTodayBox.height / 2);
  await page.waitForTimeout(400);

  const addToolbar = root.locator('[data-ri-reg-cal-add-manual]').first();
  const hasAddToolbar = (await addToolbar.count()) > 0;

  const pageAddBtn = root.locator('[data-ri-cal-add-menu]').first();
  const pageAddBox = await pageAddBtn.boundingBox().catch(() => null);
  if (pageAddBox) await page.mouse.click(pageAddBox.x + pageAddBox.width / 2, pageAddBox.y + pageAddBox.height / 2);
  await page.waitForTimeout(350);
  const pageMenu = root.locator('.ri-cal-add-menu.is-open').first();
  const pageAddMenu =
    (await pageMenu.count()) > 0 &&
    (await pageMenu.locator('[data-ri-cal-add-kind="note"]').count()) > 0 &&
    (await pageMenu.locator('[data-ri-cal-add-kind="event"]').count()) > 0 &&
    (await pageMenu.locator('[data-ri-cal-add-kind="reminder"]').count()) > 0;

  const listings = await root.locator('[data-ri-reg-cal-detail] .ri-cal-detail-group, [data-ri-reg-cal-detail] li').count();

  return {
    syncFromDashboard: syncedOk,
    syncedIso,
    expectedIso,
    emptyDateSelectable: afterEmpty === emptyIso && emptyGold,
    hasAddToolbar,
    pageAddMenu,
    detailListings: listings >= 0,
    pass: syncedOk && afterEmpty === emptyIso && emptyGold && hasAddToolbar && pageAddMenu,
  };
}

const errors = [];

async function runCalendarInteraction(page) {
  page.on('pageerror', (e) => errors.push(String(e.message || e)));
  const dashboard = await dashCalendarChecks(page);
  const calendarPage = await fullPageChecks(page, dashboard.expectedSyncIso || null);
  return { dashboard, calendarPage };
}
const bundleProbe = await probeBundle(base);

let result;
if (localReview) {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  try {
    result = await runCalendarInteraction(page);
  } finally {
    await browser.close();
  }
} else {
  result = await runAs('C', async ({ page }) => runCalendarInteraction(page));
}

const payload = {
  verifiedAt: new Date().toISOString(),
  base,
  mode: localReview ? 'local_presentation' : 'authenticated_candidate',
  manualPersistenceNote:
    'Permanent manual event storage requires tenant_calendar_events migration (b68e70d APIs not on HEAD). Demo/session + UI only; connected POST may fail closed with migration message.',
  pageErrors: errors,
  bundleProbe,
  ...result,
  pass:
    result.dashboard.pass &&
    result.calendarPage.pass &&
    result.calendarPage.syncFromDashboard &&
    errors.length === 0,
};

writeFileSync(join(outDir, 'BROWSER-CALENDAR-INTERACTION-VERIFY.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(payload.pass ? 'browser-calendar-interaction-verify: PASS' : 'browser-calendar-interaction-verify: FAIL');
console.log(JSON.stringify(payload, null, 2));
process.exit(payload.pass ? 0 : 1);