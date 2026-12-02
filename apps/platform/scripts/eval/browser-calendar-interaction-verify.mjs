#!/usr/bin/env node
/**
 * Authenticated browser — dashboard + #/calendar interaction acceptance.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { runAs } from '../uat/staging-user-sessions.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const platformRoot = join(repo, 'apps/platform');
dotenv.config({ path: join(platformRoot, '.env.local') });

const base = (process.env.FORGENIQ_UAT_BASE_URL || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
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
  await page.goto(`${base}/design-lab/regulatory-intelligence#/dashboard`, {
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
  await emptyDay.click({ force: true });
  await page.waitForTimeout(500);
  const emptySelected = await root.getAttribute('data-c1-cal-selected');
  const emptyGold = await emptyDay.evaluate((el) => el.classList.contains('ri-dash-c1-cal__cell--selected'));
  const emptyDetail = await page.locator('[data-c1-cal-detail]').first().innerText();

  const prevYm = await root.getAttribute('data-c1-cal-ym');
  await root.locator('[data-c1-cal-next]').click({ force: true });
  await page.waitForTimeout(400);
  const nextYm = await root.getAttribute('data-c1-cal-ym');
  await root.locator('[data-c1-cal-year-next]').click({ force: true }).catch(() => {});
  await page.waitForTimeout(400);
  const yearYm = await root.getAttribute('data-c1-cal-ym');

  await root.locator('[data-c1-cal-today]').click({ force: true });
  await page.waitForTimeout(500);
  const todayIso = await root.getAttribute('data-c1-cal-today');
  const todaySelected = await root.getAttribute('data-c1-cal-selected');
  const todayCell = root.locator(`[data-c1-cal-day="${todayIso}"]`).first();
  const todayGold =
    (await todayCell.count()) > 0
      ? await todayCell.evaluate((el) => el.classList.contains('ri-dash-c1-cal__cell--selected'))
      : false;

  const filterPub = root.locator('[data-c1-cal-filter="publication"]').first();
  await filterPub.click({ force: true });
  await page.waitForTimeout(300);
  const filterActive = await filterPub.evaluate((el) => el.classList.contains('is-active'));

  const hoverCell = root.locator('[data-c1-cal-day]').nth(8);
  await hoverCell.hover();
  await page.waitForTimeout(400);
  const tooltipVisible = await page
    .locator('#ri-dash-c1-cal-tooltip')
    .evaluate((el) => el && !el.hidden)
    .catch(() => false);

  const addBtn = page.locator('[data-ri-cal-add-menu]').first();
  await addBtn.click({ force: true });
  await page.waitForTimeout(350);
  const addMenuItems = await page.locator('.ri-cal-add-menu.is-open [data-ri-cal-add-kind]').count();
  await page.keyboard.press('Escape');

  const storedIso = await page.evaluate((k) => sessionStorage.getItem(k), SELECT_KEY);

  const checks = {
    bound,
    hasEnhancements,
    emptyDateSelectable: emptySelected === emptyIso && emptyGold,
    emptyDetailUpdates: emptyDetail.includes(emptyIso?.slice(8, 10) || '') || emptyDetail.length > 10,
    monthNavWorked: prevYm !== nextYm,
    yearNavWorked: yearYm !== nextYm,
    todayButton: todaySelected === todayIso && todayGold,
    filterWorks: filterActive,
    hoverPreview: tooltipVisible,
    addMenuOpens: addMenuItems >= 3,
    sessionStored: storedIso === todaySelected,
    expectedSyncIso: todaySelected,
  };
  checks.pass =
    bound &&
    hasEnhancements &&
    checks.emptyDateSelectable &&
    checks.todayButton &&
    checks.monthNavWorked &&
    checks.filterWorks &&
    checks.addMenuOpens &&
    checks.sessionStored;

  return checks;
}

async function fullPageChecks(page, expectedIso) {
  await page.goto(`${base}/design-lab/regulatory-intelligence#/calendar`, {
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
  await emptyCell.click({ force: true });
  await page.waitForTimeout(500);
  const afterEmpty = await root.getAttribute('data-ri-reg-selected');
  const emptyGold = await emptyCell.evaluate((el) => el.classList.contains('ri-dash-c1-cal__cell--selected'));

  await root.locator('[data-ri-reg-cal-today]').click({ force: true });
  await page.waitForTimeout(400);

  const addToolbar = root.locator('[data-ri-reg-cal-add-manual]').first();
  const hasAddToolbar = (await addToolbar.count()) > 0;

  return {
    syncFromDashboard: syncedOk,
    syncedIso,
    expectedIso,
    emptyDateSelectable: afterEmpty === emptyIso && emptyGold,
    hasAddToolbar,
    pass: syncedOk && afterEmpty === emptyIso && emptyGold && hasAddToolbar,
  };
}

const errors = [];
const bundleProbe = await probeBundle(base);

const result = await runAs('C', async ({ page }) => {
  page.on('pageerror', (e) => errors.push(String(e.message || e)));
  const dashboard = await dashCalendarChecks(page);
  const calendarPage = await fullPageChecks(
    page,
    dashboard.pass !== false && dashboard.expectedSyncIso ? dashboard.expectedSyncIso : null,
  );
  return { dashboard, calendarPage };
});

const payload = {
  verifiedAt: new Date().toISOString(),
  base,
  manualPersistenceNote:
    'Permanent manual event storage requires tenant_calendar_events migration (b68e70d APIs not on HEAD). Demo/session + UI only; connected POST may fail closed with migration message.',
  pageErrors: errors,
  bundleProbe,
  ...result,
  pass:
    result.dashboard.pass &&
    result.calendarPage.pass &&
    errors.length === 0 &&
    bundleProbe.ok &&
    bundleProbe.hasCalBound,
};

writeFileSync(join(outDir, 'BROWSER-CALENDAR-INTERACTION-VERIFY.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(payload.pass ? 'browser-calendar-interaction-verify: PASS' : 'browser-calendar-interaction-verify: FAIL');
console.log(JSON.stringify(payload, null, 2));
process.exit(payload.pass ? 0 : 1);