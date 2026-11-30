#!/usr/bin/env node
/**
 * Concept 1 global header — bell + customise icon after shell/chrome remounts (connected lifecycle).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const ORIGIN = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const LAB = `${ORIGIN}/design-lab/regulatory-intelligence/index.html`;
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `concept1-header-chrome-${new Date().toISOString().slice(0, 10)}`);

mkdirSync(OUT, { recursive: true });
const results = [];
const record = (id, status, detail = '') => results.push({ id, status, detail });

async function readHeaderState(page) {
  return page.evaluate(() => {
    const right = document.querySelector('.ri-chrome__right');
    const ids = right ? [...right.children].map((el) => el.id || el.className?.split?.(' ')?.[0] || el.tagName) : [];
    const alerts = document.getElementById('chrome-notifications');
    const alertsRect = alerts?.getBoundingClientRect();
    return {
      order: ids,
      bell: Boolean(document.getElementById('c1-chrome-notifications')),
      customize: Boolean(document.getElementById('c1-chrome-customize')),
      alertsText: (alerts?.textContent || '').trim(),
      alertsVisible: alertsRect ? alertsRect.width > 4 && alertsRect.height > 4 : false,
      bellSize: document.querySelector('.ri-dash-c1-notify__bell')?.getBoundingClientRect(),
      customizeSize: document.querySelector('.ri-dash-c1-customize-chrome')?.getBoundingClientRect(),
    };
  });
}

await requireUatPersonas(['A'], { label: 'hosted-concept1-header-chrome' });

await runAs('A', async ({ page }) => {
  try {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(`${LAB}#/dashboard-concepts/1`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 90_000 });
    await page.waitForFunction(
      () => Boolean(document.getElementById('c1-chrome-notifications')) && Boolean(document.getElementById('c1-chrome-customize')),
      null,
      { timeout: 90_000 },
    );
    await page.locator('.ri-chrome__right').screenshot({ path: join(OUT, '00-first-paint-header.png') });
    let state = await readHeaderState(page);
    record('initial-bell', state.bell ? 'PASS' : 'FAIL', JSON.stringify(state));
    record('initial-customize', state.customize && state.customizeSize?.width >= 8 ? 'PASS' : 'FAIL', JSON.stringify(state));
    record('initial-no-visible-alerts', !state.alertsVisible ? 'PASS' : 'FAIL', state.alertsText);
    await page.locator('.ri-chrome__right').screenshot({ path: join(OUT, '01-header-after-load.png') });

    await page.evaluate(() => {
      const app = document.getElementById('ri-app');
      if (!app) return;
      document.dispatchEvent(new CustomEvent('ri-chrome-rendered', { bubbles: false }));
    });
    await page.waitForTimeout(400);
    state = await readHeaderState(page);
    record('after-chrome-event-bell', state.bell ? 'PASS' : 'FAIL', JSON.stringify(state));
    record('after-chrome-event-customize', state.customize ? 'PASS' : 'FAIL');
    await page.locator('.ri-chrome__right').screenshot({ path: join(OUT, '02-header-after-chrome-remount.png') });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 90_000 });
    await page.waitForSelector('#c1-chrome-notifications', { timeout: 60_000 });
    await page.waitForSelector('#c1-chrome-customize', { timeout: 60_000 });
    state = await readHeaderState(page);
    record('after-refresh-bell', state.bell ? 'PASS' : 'FAIL');
    record('after-refresh-customize', state.customize ? 'PASS' : 'FAIL');
    record('after-refresh-alerts-hidden', !state.alertsVisible ? 'PASS' : 'FAIL', state.alertsText);
    await page.locator('.ri-chrome__right').screenshot({ path: join(OUT, '03-header-after-refresh.png') });

    const askIdx = state.order.indexOf('chrome-ask-ri');
    const bellIdx = state.order.indexOf('c1-chrome-notifications');
    const customIdx = state.order.indexOf('c1-chrome-customize');
    const homeIdx = state.order.findIndex((x) => typeof x === 'string' && x.includes('ri-chrome__link'));
    const orderOk = askIdx >= 0 && bellIdx > askIdx && customIdx > bellIdx && homeIdx > customIdx;
    record('header-order', orderOk ? 'PASS' : 'FAIL', JSON.stringify(state.order));

    await page.locator('.ri-dash-c1-notify__bell').click({ timeout: 10_000 });
    await page.waitForFunction(() => document.querySelector('.ri-dash-c1-notify.is-open'), null, { timeout: 10_000 });
    record('bell-click-opens-panel', 'PASS');
    await page.locator('.ri-chrome__right').screenshot({ path: join(OUT, '04-bell-panel-open.png') });
    await page.keyboard.press('Escape');

    await page.evaluate(() => document.querySelector('#c1-chrome-customize [data-c1-customize-open]')?.click());
    await page.waitForFunction(() => document.documentElement.dataset.c1DashboardEdit === '1', null, { timeout: 30_000 });
    record('customize-click-opens-library', 'PASS');
    await page.locator('.ri-chrome__right').screenshot({ path: join(OUT, '05-customize-active.png') });

    const summary = {
      capturedAt: new Date().toISOString(),
      origin: `${ORIGIN}#/dashboard-concepts/1`,
      results,
      pass: results.filter((r) => r.status === 'PASS').length,
      fail: results.filter((r) => r.status === 'FAIL').length,
    };
    writeFileSync(join(OUT, 'HEADER-CHROME-UAT.json'), JSON.stringify(summary, null, 2));
    console.log(
      `hosted-concept1-header-chrome: ${summary.fail > 0 ? 'FAIL' : 'PASS'} pass=${summary.pass} fail=${summary.fail}`,
    );
    if (summary.fail > 0) process.exit(1);
  } catch (err) {
    record('abort', 'FAIL', err?.message || String(err));
    writeFileSync(
      join(OUT, 'HEADER-CHROME-UAT.json'),
      JSON.stringify({ results, pass: 0, fail: 1 }, null, 2),
    );
    process.exit(1);
  }
});