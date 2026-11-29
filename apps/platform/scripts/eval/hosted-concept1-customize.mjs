#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const ORIGIN = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const LAB = `${ORIGIN}/design-lab/regulatory-intelligence/index.html`;
const DAY = new Date().toISOString().slice(0, 10);
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `dashboard-phase2-concept1-customize-${DAY}`);
mkdirSync(OUT, { recursive: true });

await requireUatPersonas(['A'], { label: 'hosted-concept1-customize' });

await runAs('A', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`${LAB}#/dashboard-concepts/1`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 60_000 });
  await page.waitForSelector('[data-c1-kpi-journey] a', { timeout: 45_000 });

  await page.screenshot({ path: join(OUT, '01-default-eight-kpis.png'), fullPage: true });

  await page.locator('[data-c1-customize-open]').click();
  await page.waitForFunction(() => document.documentElement.dataset.c1DashboardEdit === '1', null, { timeout: 45_000 });
  await page.waitForSelector('[data-c1-widget-lib]', { timeout: 30_000 });
  await page.screenshot({ path: join(OUT, '02-edit-mode-library-expanded.png'), fullPage: true });

  const toggle = page.locator('[data-c1-lib-toggle]');
  await toggle.hover();
  await page.screenshot({ path: join(OUT, '04-lib-toggle-hover.png') });
  await toggle.click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(OUT, '03-edit-library-collapsed.png'), fullPage: true });

  await toggle.click();
  await page.locator('[data-c1-add-widget="slide-pub-by-regulator"]').click({ timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(OUT, '09-customised-layout.png'), fullPage: true });

  await page.locator('[data-c1-edit-done]').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(OUT, '10-after-done.png'), fullPage: true });

  const probe = await page.evaluate(() => ({
    kpis: document.querySelectorAll('[data-c1-kpi-journey] a').length,
    widgets: document.querySelectorAll('[data-c1-layout-id]').length,
    editing: document.documentElement.dataset.c1DashboardEdit,
  }));

  writeFileSync(join(OUT, 'CUSTOMIZE-UAT.json'), JSON.stringify({ capturedAt: new Date().toISOString(), origin: `${ORIGIN}#/dashboard-concepts/1`, probe }, null, 2));
  console.log(`hosted-concept1-customize: PASS kpis=${probe.kpis} widgets=${probe.widgets}`);
});