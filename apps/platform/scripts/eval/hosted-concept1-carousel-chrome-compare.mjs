#!/usr/bin/env node
/**
 * Before/after hosted captures: full dashboard vs KPI clip (carousel panels only differ).
 */
import { mkdirSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';
import { playwrightLaunchOptions } from './playwright-ci-launch.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const ORIGIN = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const LAB = `${ORIGIN}/design-lab/regulatory-intelligence/index.html`;
const DAY = new Date().toISOString().slice(0, 10);
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `dashboard-phase2-concept1-carousel-${DAY}`);
mkdirSync(OUT, { recursive: true });

const BEFORE_CANDIDATES = [
  join(repoRoot, 'docs', 'uat', 'evidence', 'dashboard-phase2-concept1-2026-11-29', 'concept1-hosted-1920x1080.png'),
  join(repoRoot, 'docs', 'uat', 'evidence', `dashboard-phase2-concept1-${DAY}`, 'concept1-hosted-1920x1080.png'),
].filter((p) => existsSync(p));

await requireUatPersonas(['A'], { label: 'hosted-concept1-carousel-chrome-compare' });

await runAs('A', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`${LAB}#/dashboard-concepts/1`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForSelector('#ri-sidebar .ri-sidebar__nav', { timeout: 60_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 60_000 });
  await page.waitForSelector('[data-dash-concept="1"] .ri-dash-c1-carousel', { timeout: 45_000 });

  const afterFull = join(OUT, 'concept1-after-carousel-full.png');
  await page.screenshot({ path: afterFull, fullPage: false });

  const kpiClip = await page.locator('[data-dash-concept="1"] .ri-dash-c1__row--kpi').first().boundingBox();
  if (kpiClip) {
    await page.screenshot({
      path: join(OUT, 'concept1-after-kpi-row-clip.png'),
      clip: kpiClip,
    });
  }
  const analyticsClip = await page.locator('[data-dash-concept="1"] .ri-dash-c1__row--analytics').first().boundingBox();
  if (analyticsClip) {
    await page.screenshot({
      path: join(OUT, 'concept1-after-analytics-row-clip.png'),
      clip: analyticsClip,
    });
  }

  const before = BEFORE_CANDIDATES[0];
  if (before) copyFileSync(before, join(OUT, 'concept1-before-carousel-full.png'));

  const chromeProbe = await page.evaluate(() => {
    const panel = document.querySelector('[data-dash-concept="1"] .ri-dash-c1-panel');
    const header = document.querySelector('.ri-shell-header');
    const sidebar = document.querySelector('#ri-sidebar');
    const cs = panel ? getComputedStyle(panel) : null;
    const carousels = [...document.querySelectorAll('[data-dash-concept="1"] .ri-dash-c1-carousel')];
    return {
      panelBackground: cs?.backgroundColor || null,
      panelBlur: cs?.backdropFilter || cs?.webkitBackdropFilter || null,
      headerBg: header ? getComputedStyle(header).backgroundColor : null,
      sidebarBg: sidebar ? getComputedStyle(sidebar).backgroundColor : null,
      carouselCount: carousels.length,
      minimalistNav: carousels.every(
        (c) => c.querySelector('[data-c1-title]') && !c.querySelector('[data-c1-select]') && !c.querySelector('[data-c1-go]'),
      ),
      navTitles: carousels.map((c) => c.querySelector('[data-c1-title]')?.textContent?.trim() || ''),
    };
  });

  for (let n = 0; n < 3; n += 1) {
    const next = page.locator('[data-dash-concept="1"] .ri-dash-c1-carousel').nth(n).locator('[data-c1-next]');
    await next.click();
    await page.waitForTimeout(450);
  }
  await page.screenshot({
    path: join(OUT, 'concept1-after-carousel-nav-click.png'),
    fullPage: false,
  });

  writeFileSync(
    join(OUT, 'CAROUSEL-CHROME-COMPARE.json'),
    JSON.stringify(
      {
        capturedAt: new Date().toISOString(),
        origin: `${ORIGIN}#/dashboard-concepts/1`,
        beforeReference: before || null,
        afterFull,
        chromeProbe,
      },
      null,
      2,
    ),
  );
  console.log(`hosted-concept1-carousel-chrome-compare: PASS ${afterFull} carousels=${chromeProbe.carouselCount}`);
});