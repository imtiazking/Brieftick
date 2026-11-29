#!/usr/bin/env node
/**
 * Hosted Concept 1 — normal + hovered panel/row screenshots (1920×1080).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';
import { playwrightLaunchOptions } from './playwright-ci-launch.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const ORIGIN = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const LAB = `${ORIGIN}/design-lab/regulatory-intelligence/index.html`;
const DAY = new Date().toISOString().slice(0, 10);
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `dashboard-phase2-concept1-glass-${DAY}`);
mkdirSync(OUT, { recursive: true });

await requireUatPersonas(['A'], { label: 'hosted-concept1-hover' });

const shots = [];

await runAs('A', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`${LAB}#/dashboard-concepts/1`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForSelector('[data-dash-concept="1"]', { timeout: 60_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 60_000 });
  const root = page.locator('[data-dash-concept="1"]');

  const capture = async (name) => {
    const path = join(OUT, `${name}.png`);
    await page.screenshot({ path, fullPage: false });
    shots.push(name);
    return path;
  };

  await capture('concept1-glass-normal-1920x1080');

  await root.locator('.ri-dash-c1-kpi__card').nth(0).hover();
  await page.waitForTimeout(220);
  await capture('concept1-hover-kpi-publications');

  await root.locator('.ri-dash-c1-panel--trend').hover();
  await page.waitForTimeout(220);
  await capture('concept1-hover-panel-trend');

  await root.locator('.ri-dash-c1-exposure__row').first().hover();
  await page.waitForTimeout(220);
  await capture('concept1-hover-exposure-row');

  const timelineLi = root.locator('.ri-dash-c1-timeline .ri-dash-timeline li').first();
  if (await timelineLi.count()) {
    await timelineLi.hover();
    await page.waitForTimeout(220);
    await capture('concept1-hover-timeline-row');
  }

  const actionLi = root.locator('.ri-dash-c1-actions .ri-dash-actions li').first();
  if (await actionLi.count()) {
    await actionLi.hover();
    await page.waitForTimeout(220);
    await capture('concept1-hover-priority-action');
  }

  const calEvent = root.locator('.ri-dash-c1-cal__events li').first();
  if (await calEvent.count()) {
    await calEvent.hover();
    await page.waitForTimeout(220);
    await capture('concept1-hover-calendar-event');
  } else {
    const calCell = root.locator('.ri-dash-c1-cal__cell--event').first();
    if (await calCell.count()) {
      await calCell.hover();
      await page.waitForTimeout(220);
      await capture('concept1-hover-calendar-cell');
    }
  }

  const railHidden = await page.evaluate(() => document.getElementById('ri-calendar-rail')?.hidden === true);
  writeFileSync(
    join(OUT, 'HOVER-EVIDENCE.json'),
    JSON.stringify({ origin: ORIGIN, at: new Date().toISOString(), shots, railHidden, viewport: '1920x1080' }, null, 2),
  );
  console.log(`hosted-dashboard-concept1-hover-evidence: PASS ${shots.length} shots @ ${OUT}`);
});