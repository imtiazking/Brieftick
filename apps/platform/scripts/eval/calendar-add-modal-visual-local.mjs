#!/usr/bin/env node
/**
 * Local visual review — calendar + Add dropdown and three modals (genuine clicks).
 * Use stable review server: FORGENIQ_REVIEW_PORT=3001 from apps/platform.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { chromium } from 'playwright';
import { loadUatAgentEnv, runAs } from '../uat/staging-user-sessions.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const platformRoot = join(repo, 'apps/platform');
dotenv.config({ path: join(platformRoot, '.env.local') });

const localReview = process.env.FORGENIQ_CAL_LOCAL_REVIEW !== '0';
const port = process.env.FORGENIQ_REVIEW_PORT || '3001';
const base = (
  localReview
    ? process.env.FORGENIQ_LOCAL_REVIEW_ORIGIN || `http://127.0.0.1:${port}`
    : process.env.FORGENIQ_AUTH_BASE || process.env.FORGENIQ_UAT_BASE_URL || 'https://candidate-staging.forgeniq.com'
).replace(/\/$/, '');
const presentationQs = localReview ? '?mode=presentation&v=ri-cal-visual' : '';
const lab = `${base}/design-lab/regulatory-intelligence/index.html${presentationQs}`;
if (!localReview) loadUatAgentEnv();
const hosted = process.env.FORGENIQ_CAL_VISUAL_HOSTED === '1';
const outDir = join(
  repo,
  `docs/uat/evidence/ri-cal-staging-release-2026-12-03/${hosted ? 'hosted-calendar-visual-tranche' : 'calendar-visual-tranche'}`,
);
const dashHash = localReview ? '#/dashboard-concepts/1' : '#/dashboard';
mkdirSync(outDir, { recursive: true });

const checks = [];
const pass = (id, detail = '') => checks.push({ id, ok: true, detail });
const fail = (id, detail = '') => checks.push({ id, ok: false, detail });

async function click(locator) {
  await locator.scrollIntoViewIfNeeded();
  await locator.click({ timeout: 15000 });
}

async function openAddDropdown(page, root) {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const btn = root.locator('[data-ri-cal-add-menu]').first();
  const menuOpen = await page.locator('.ri-cal-add-menu--portaled.is-open').count();
  if (menuOpen) await click(btn);
  await click(btn);
  const menu = page.locator('.ri-cal-add-menu--portaled.is-open');
  await menu.waitFor({ state: 'visible', timeout: 8000 });
  const opacity = await menu.evaluate((el) => {
    const bg = getComputedStyle(el).backgroundColor;
    return { bg, z: getComputedStyle(el).zIndex };
  });
  return { menu, btn, opacity };
}

async function openModalFromMenu(page, root, kind, shotName) {
  const { menu } = await openAddDropdown(page, root);
  await click(menu.locator(`[data-ri-cal-add-kind="${kind}"]`));
  const dlg = page.locator('dialog.ri-cal-modal[open]');
  await dlg.waitFor({ state: 'visible', timeout: 8000 });
  const box = await dlg.boundingBox();
  const backdrop = await page.evaluate(() => {
    const d = document.querySelector('dialog.ri-cal-modal[open]');
    return Boolean(d && d.open);
  });
  await page.screenshot({ path: join(outDir, shotName), fullPage: false });
  await page.keyboard.press('Escape');
  await dlg.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  return { box, backdrop };
}

async function runVisual(page) {
    await page.goto(`${lab}${dashHash}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    if (!localReview) {
      await page.waitForResponse((r) => r.url().includes('/api/ri-lab/calendar') && r.status() === 200, { timeout: 120000 }).catch(() => {});
    }
    await page.waitForTimeout(localReview ? 6000 : 3000);
    const dashRoot = page.locator('[data-c1-cal-root]').first();
    await dashRoot.waitFor({ state: 'visible', timeout: 90000 });
    const day = await dashRoot.locator('[data-c1-cal-day]').nth(10);
    if (await day.count()) await click(day);

    const { menu, opacity } = await openAddDropdown(page, dashRoot);
    await page.screenshot({ path: join(outDir, '01-dashboard-add-dropdown.png'), fullPage: false });
    if (menu) pass('dashboard_dropdown_visible', JSON.stringify(opacity));
    else fail('dashboard_dropdown_visible');

    for (const [kind, file] of [
      ['note', '02-dashboard-add-note-modal.png'],
      ['event', '03-dashboard-add-event-modal.png'],
      ['reminder', '04-dashboard-add-reminder-modal.png'],
    ]) {
      const res = await openModalFromMenu(page, dashRoot, kind, file);
      if (res.box && res.box.width > 200) pass(`dashboard_${kind}_modal`, `${res.box.width}x${res.box.height}`);
      else fail(`dashboard_${kind}_modal`, 'dialog not visible');
    }

    const selectedBefore = await dashRoot.getAttribute('data-c1-cal-selected');
    const fullNav = dashRoot.locator('[data-ri-cal-full-nav]');
    await fullNav.scrollIntoViewIfNeeded();
    await click(fullNav);
    await page.waitForTimeout(4000);
    const hash = await page.evaluate(() => location.hash);
    const pageRoot = page.locator('[data-ri-reg-calendar]').first();
    await pageRoot.waitFor({ state: 'visible', timeout: 60000 });
    const selectedAfter = await pageRoot.getAttribute('data-ri-reg-selected');
    await page.screenshot({ path: join(outDir, '09-full-calendar-navigation.png'), fullPage: false });
    if (hash === '#/calendar') pass('full_calendar_hash');
    else fail('full_calendar_hash', hash);
    if (selectedBefore && selectedBefore === selectedAfter) pass('full_calendar_date_preserved', selectedBefore);
    else fail('full_calendar_date_preserved', `${selectedBefore} -> ${selectedAfter}`);
    const sidebarActive = await page.evaluate(() => {
      const active = document.querySelector(
        '.ri-sidebar__nav a.is-active[href="#/calendar"], .ri-sidebar__nav [href="#/calendar"].is-active',
      );
      return active?.textContent?.trim() || '';
    });
    if (/regulatory calendar/i.test(sidebarActive)) pass('sidebar_calendar_active', sidebarActive);
    else fail('sidebar_calendar_active', sidebarActive || 'none');

    const regMenu = await openAddDropdown(page, pageRoot);
    await page.screenshot({ path: join(outDir, '05-dedicated-add-dropdown.png'), fullPage: false });
    if (regMenu.menu) pass('dedicated_dropdown_visible');
    else fail('dedicated_dropdown_visible');

    for (const [kind, file] of [
      ['note', '06-dedicated-add-note-modal.png'],
      ['event', '07-dedicated-add-event-modal.png'],
      ['reminder', '08-dedicated-add-reminder-modal.png'],
    ]) {
      await openModalFromMenu(page, pageRoot, kind, file);
      pass(`dedicated_${kind}_modal_open`);
    }

    const detailText = await page.locator('[data-c1-cal-detail], [data-ri-reg-cal-day-detail]').first().innerText();
    const devSection = detailText.match(/Regulatory developments[\s\S]*?(?=Deadlines|Notes and events|$)/i)?.[0] || '';
    const notesSection = detailText.match(/Notes and events[\s\S]*/i)?.[0] || '';
    const calSyncInDev = /\bCAL-?SYNC\b/i.test(devSection);
    const manualInNotes =
      /\[Demo\]|Board papers|Notes and events/i.test(notesSection) || notesSection.length > 20;
    if (!calSyncInDev && (manualInNotes || !/\bCAL-?SYNC\b/i.test(detailText))) {
      pass('categorisation_manual_section', detailText.slice(0, 160));
    } else fail('categorisation_manual_section', calSyncInDev ? 'CAL-SYNC under developments' : 'manual section missing');
    await page.screenshot({ path: join(outDir, '10-categorised-day-detail.png'), fullPage: false });
}

const browser = await chromium.launch({ headless: true });
try {
  if (localReview) {
    const context = await browser.newContext({ viewport: { width: 1360, height: 900 } });
    const page = await context.newPage();
  try {
    await runVisual(page);
  } finally {
    await context.close();
  }
  } else {
    await runAs('A', async ({ page }) => {
      await runVisual(page);
    });
  }
} finally {
  await browser.close();
}

const ok = checks.every((c) => c.ok);
const payload = {
  verifiedAt: new Date().toISOString(),
  base,
  mode: localReview ? 'local_presentation' : 'uat_user_a',
  ok,
  checks,
  screenshotsDir: outDir,
};
writeFileSync(join(outDir, 'RESULT.json'), `${JSON.stringify(payload, null, 2)}\n`);
const scriptId = hosted ? 'hosted-calendar-visual-acceptance' : 'calendar-add-modal-visual-local';
console.log(ok ? `${scriptId}: PASS` : `${scriptId}: FAIL`);
console.log(JSON.stringify(payload, null, 2));
process.exit(ok ? 0 : 1);