#!/usr/bin/env node
/**
 * Concept 1 notification bell — default, hover, and open panel captures.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const ORIGIN = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const LAB = `${ORIGIN}/design-lab/regulatory-intelligence/index.html`;
const DAY = new Date().toISOString().slice(0, 10);
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `dashboard-phase2-concept1-bell-${DAY}`);
mkdirSync(OUT, { recursive: true });

await requireUatPersonas(['A'], { label: 'hosted-concept1-notification-bell' });

await runAs('A', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`${LAB}#/dashboard-concepts/1`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForSelector('#ri-sidebar .ri-sidebar__nav', { timeout: 60_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 60_000 });
  await page.waitForSelector('#c1-chrome-notifications .ri-dash-c1-notify__bell', { timeout: 45_000 });

  const bell = page.locator('#c1-chrome-notifications .ri-dash-c1-notify__bell');
  const badge = page.locator('[data-c1-notify-badge]');
  const badgeText = await badge.isHidden() ? '0' : (await badge.textContent())?.trim() || '0';

  const defaultClip = await bell.boundingBox();
  if (defaultClip) {
    await page.screenshot({
      path: join(OUT, 'concept1-bell-default.png'),
      clip: {
        x: Math.max(0, defaultClip.x - 48),
        y: Math.max(0, defaultClip.y - 16),
        width: Math.min(1920, defaultClip.width + 160),
        height: defaultClip.height + 32,
      },
    });
  }

  await bell.hover();
  await page.waitForTimeout(200);
  if (defaultClip) {
    await page.screenshot({
      path: join(OUT, 'concept1-bell-hover.png'),
      clip: {
        x: Math.max(0, defaultClip.x - 48),
        y: Math.max(0, defaultClip.y - 16),
        width: Math.min(1920, defaultClip.width + 160),
        height: defaultClip.height + 32,
      },
    });
  }

  await bell.click();
  await page.waitForSelector('#c1-chrome-notifications.is-open .ri-dash-c1-notify__panel', { timeout: 10_000 });
  await page.waitForTimeout(320);
  await page.screenshot({ path: join(OUT, 'concept1-bell-panel-open.png'), fullPage: false });

  const probe = await page.evaluate(() => {
    const alerts = document.getElementById('chrome-notifications');
    const host = document.getElementById('c1-chrome-notifications');
    const badge = document.querySelector('[data-c1-notify-badge]');
    return {
      alertsHidden: alerts ? getComputedStyle(alerts).clip.includes('rect') || alerts.offsetWidth <= 1 : null,
      bellPresent: Boolean(host),
      panelOpen: host?.classList.contains('is-open'),
      badgeText: badge?.hidden ? '0' : badge?.textContent?.trim() || '0',
      listItems: host?.querySelectorAll('.ri-dash-c1-notify__item')?.length ?? 0,
      viewAllHref: host?.querySelector('.ri-dash-c1-notify__all')?.getAttribute('href'),
    };
  });

  writeFileSync(
    join(OUT, 'BELL-UAT.json'),
    JSON.stringify(
      { capturedAt: new Date().toISOString(), origin: `${ORIGIN}#/dashboard-concepts/1`, badgeText, probe },
      null,
      2,
    ),
  );
  console.log(`hosted-concept1-notification-bell: PASS ${OUT} badge=${badgeText} items=${probe.listItems}`);
});