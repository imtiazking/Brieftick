#!/usr/bin/env node
/**
 * Concept 1 row 4 — full page + intel row clip + per-panel carousels.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const ORIGIN = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const LAB = `${ORIGIN}/design-lab/regulatory-intelligence/index.html`;
const DAY = new Date().toISOString().slice(0, 10);
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `dashboard-phase2-concept1-row4-${DAY}`);
mkdirSync(OUT, { recursive: true });

await requireUatPersonas(['A'], { label: 'hosted-concept1-row4' });

await runAs('A', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`${LAB}#/dashboard-concepts/1`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForSelector('#ri-sidebar .ri-sidebar__nav', { timeout: 60_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 60_000 });
  await page.waitForSelector('[data-dash-concept="1"] .ri-dash-c1__row--intel', { timeout: 45_000 });

  await page.screenshot({ path: join(OUT, 'concept1-full-with-row4.png'), fullPage: true });

  const row = page.locator('[data-dash-concept="1"] .ri-dash-c1__row--intel');
  await row.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await row.screenshot({ path: join(OUT, 'concept1-row4-intel-panels.png') });

  const panels = [
    { key: 'hotspots', section: '.ri-dash-c1-panel--hotspots' },
    { key: 'risk-matrix', section: '.ri-dash-c1-panel--risk-matrix' },
    { key: 'emerging', section: '.ri-dash-c1-panel--emerging' },
  ];
  for (const { key, section } of panels) {
    const panel = page.locator(`[data-dash-concept="1"] ${section}`);
    await panel.locator(`[data-c1-carousel="${key}"] [data-c1-next]`).click();
    await page.waitForTimeout(400);
    await panel.scrollIntoViewIfNeeded();
    await panel.screenshot({ path: join(OUT, `concept1-panel-${key}-slide2.png`) });
  }

  const probe = await page.evaluate(() => ({
    row4Carousels: document.querySelectorAll('[data-dash-concept="1"] .ri-dash-c1__row--intel .ri-dash-c1-carousel').length,
    totalCarousels: document.querySelectorAll('[data-dash-concept="1"] .ri-dash-c1-carousel').length,
    row3Panels: document.querySelectorAll('[data-dash-concept="1"] .ri-dash-c1__row--triple .ri-dash-c1-panel').length,
    row2Panels: document.querySelectorAll('[data-dash-concept="1"] .ri-dash-c1__row--analytics .ri-dash-c1-panel').length,
  }));

  writeFileSync(join(OUT, 'ROW4-UAT.json'), JSON.stringify({ capturedAt: new Date().toISOString(), origin: `${ORIGIN}#/dashboard-concepts/1`, probe }, null, 2));
  console.log(`hosted-concept1-row4: PASS carousels=${probe.totalCarousels} row4=${probe.row4Carousels}`);
});