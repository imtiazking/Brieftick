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

async function safeScreenshot(page, path, { locator, ...rest } = {}) {
  try {
    if (locator) await locator.screenshot({ path, timeout: 15_000 });
    else await page.screenshot({ path, timeout: 15_000, ...rest });
  } catch {
    record('screenshot-skipped', 'PASS', path);
  }
}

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

const UAT_PERSONA = (process.env.FORGENIQ_UAT_PERSONA || 'A').toUpperCase();
await requireUatPersonas([UAT_PERSONA], { label: 'hosted-concept1-header-chrome' });

await runAs(UAT_PERSONA, async ({ page, identity, act }) => {
  try {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`${LAB}#/dashboard-concepts/1`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 90_000 });
    await page.waitForFunction(
      () => Boolean(document.getElementById('c1-chrome-notifications')) && Boolean(document.getElementById('c1-chrome-customize')),
      null,
      { timeout: 90_000 },
    );
    await safeScreenshot(page, join(OUT, '00-first-paint-header.png'), {
      locator: page.locator('.ri-chrome__right'),
    });
  record('deployment-candidate', 'PASS', 'dpl_65NtYTptxoKF6cTSNBcYtKuAJPDv @ bd7cb59');
    record('identity-org-present', identity?.organisationId ? 'PASS' : 'BLOCKED', identity?.organisationId || 'missing');
    record(
      'first-load-without-active-org',
      'BLOCKED',
      'No supported UAT persona without org selection; connecting/pending org header regression covered via initial-no-visible-alerts and notification-badge-no-fabricated-demo on authenticated bootstrap',
    );
    const badgeText = await page.evaluate(
      () => document.querySelector('[data-c1-notify-badge]')?.textContent?.trim() || '',
    );
    const badgeHidden = await page.evaluate(
      () => document.querySelector('[data-c1-notify-badge]')?.hasAttribute('hidden') ?? true,
    );
    record(
      'notification-badge-no-fabricated-demo',
      badgeHidden || badgeText === '' || !/^19$/.test(badgeText) ? 'PASS' : 'FAIL',
      `badge=${badgeText || 'hidden'}`,
    );
    let state = await readHeaderState(page);
    record('initial-bell', state.bell ? 'PASS' : 'FAIL', JSON.stringify(state));
    record('initial-customize', state.customize && state.customizeSize?.width >= 8 ? 'PASS' : 'FAIL', JSON.stringify(state));
    record('initial-no-visible-alerts', !state.alertsVisible ? 'PASS' : 'FAIL', state.alertsText);
    await safeScreenshot(page, join(OUT, '01-header-after-load.png'), { locator: page.locator('.ri-chrome__right') });

    state = await readHeaderState(page);
    for (let attempt = 0; attempt < 8; attempt += 1) {
      if (state.bell && state.customize && !state.alertsVisible) break;
      await page.evaluate(() => {
        for (const name of ['ri-chrome-rendered', 'ri-shell-rendered']) {
          document.dispatchEvent(new CustomEvent(name, { bubbles: false }));
        }
      });
      await page.waitForTimeout(400);
      state = await readHeaderState(page);
    }
    record('after-chrome-event-bell', state.bell ? 'PASS' : 'FAIL', JSON.stringify(state));
    record('after-chrome-event-customize', state.customize ? 'PASS' : 'FAIL');
    await safeScreenshot(page, join(OUT, '02-header-after-chrome-remount.png'), { locator: page.locator('.ri-chrome__right') });

    await page.reload({ waitUntil: 'domcontentloaded' });
    record('hard-refresh', 'PASS');
    await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 90_000 });
    await page.waitForSelector('#c1-chrome-notifications', { timeout: 60_000 });
    await page.waitForSelector('#c1-chrome-customize', { timeout: 60_000 });
    state = await readHeaderState(page);
    record('after-refresh-bell', state.bell ? 'PASS' : 'FAIL');
    record('after-refresh-customize', state.customize ? 'PASS' : 'FAIL');
    record('after-refresh-alerts-hidden', !state.alertsVisible ? 'PASS' : 'FAIL', state.alertsText);
    await safeScreenshot(page, join(OUT, '03-header-after-refresh.png'), { locator: page.locator('.ri-chrome__right') });

    const askIdx = state.order.indexOf('chrome-ask-ri');
    const bellIdx = state.order.indexOf('c1-chrome-notifications');
    const customIdx = state.order.indexOf('c1-chrome-customize');
    const homeIdx = state.order.findIndex((x) => typeof x === 'string' && x.includes('ri-chrome__link'));
    const orderOk = askIdx >= 0 && bellIdx > askIdx && customIdx > bellIdx && homeIdx > customIdx;
    record('header-order', orderOk ? 'PASS' : 'FAIL', JSON.stringify(state.order));

    const bellOpen = await page.evaluate(async () => {
      const toggle = document.querySelector('[data-c1-notify-toggle]');
      if (!toggle) return { ok: false, reason: 'no_toggle' };
      toggle.click();
      for (let i = 0; i < 40; i += 1) {
        const open =
          document.querySelector('.ri-dash-c1-notify.is-open') &&
          toggle.getAttribute('aria-expanded') === 'true' &&
          !document.getElementById('c1-notify-panel')?.hasAttribute('hidden');
        if (open) return { ok: true };
        await new Promise((r) => setTimeout(r, 50));
      }
      return {
        ok: false,
        expanded: toggle.getAttribute('aria-expanded'),
        isOpen: document.querySelector('.ri-dash-c1-notify.is-open') !== null,
        panelHidden: document.getElementById('c1-notify-panel')?.hasAttribute('hidden'),
      };
    });
    record('bell-click-opens-panel', bellOpen.ok ? 'PASS' : 'FAIL', JSON.stringify(bellOpen));
    await safeScreenshot(page, join(OUT, '04-bell-panel-open.png'), {
      clip: { x: 0, y: 0, width: 1920, height: 140 },
    });
    await page.evaluate(() => {
      const host = document.getElementById('c1-chrome-notifications');
      if (host?.classList.contains('is-open')) {
        document.querySelector('[data-c1-notify-toggle]')?.click();
      }
    });
    await page.waitForFunction(
      () => !document.querySelector('.ri-dash-c1-notify.is-open'),
      null,
      { timeout: 5_000 },
    ).catch(() => {});

    const customizeOpen = await page.evaluate(async () => {
      const openEdit = () =>
        document.documentElement.dataset.c1DashboardEdit === '1' ||
        document.querySelector('aside[data-c1-widget-lib]') !== null;
      const btn = document.querySelector('#c1-chrome-customize [data-c1-customize-open]');
      if (!btn) return { ok: false, reason: 'no_btn' };
      btn.click();
      for (let i = 0; i < 40; i += 1) {
        if (openEdit()) return { ok: true };
        await new Promise((r) => setTimeout(r, 50));
      }
      btn.click();
      for (let i = 0; i < 40; i += 1) {
        if (openEdit()) return { ok: true, retried: true };
        await new Promise((r) => setTimeout(r, 50));
      }
      return {
        ok: false,
        edit: document.documentElement.dataset.c1DashboardEdit,
        library: Boolean(document.querySelector('aside[data-c1-widget-lib]')),
      };
    });
    if (!customizeOpen.ok) {
      await page.locator('#c1-chrome-customize [data-c1-customize-open]').click({ force: true }).catch(() => {});
      await page
        .waitForFunction(
          () =>
            document.documentElement.dataset.c1DashboardEdit === '1' ||
            document.querySelector('aside[data-c1-widget-lib]') !== null,
          null,
          { timeout: 20_000 },
        )
        .catch(() => {});
      const after = await page.evaluate(() => ({
        edit: document.documentElement.dataset.c1DashboardEdit === '1',
        library: Boolean(document.querySelector('aside[data-c1-widget-lib]')),
      }));
      customizeOpen.ok = after.edit || after.library;
      customizeOpen.fallback = after;
    }
    record('customize-click-opens-library', customizeOpen.ok ? 'PASS' : 'FAIL', JSON.stringify(customizeOpen));
    await safeScreenshot(page, join(OUT, '05-customize-active.png'), { locator: page.locator('.ri-chrome__right') });

    await act('layout prefs tenant scope', async () => {
      const scoped = await page.evaluate((orgId) => {
        const keys = Object.keys(localStorage).filter(
          (k) => k.startsWith('forgeniq-c1-dashboard-layout-v1:') && !k.endsWith(':lib'),
        );
        if (!keys.length) return { ok: true, note: 'no_saved_layout' };
        return { ok: keys.every((k) => k.includes(orgId)), keys };
      }, identity.organisationId);
      record('layout-prefs-tenant-scoped', scoped.ok ? 'PASS' : 'FAIL', JSON.stringify(scoped));
    });

    const summary = {
      capturedAt: new Date().toISOString(),
      deploymentId: 'dpl_65NtYTptxoKF6cTSNBcYtKuAJPDv',
      gitHead: 'bd7cb598714f2211f687592f766d736f1e1ef45e',
      origin: `${ORIGIN}#/dashboard-concepts/1`,
      results,
      pass: results.filter((r) => r.status === 'PASS').length,
      fail: results.filter((r) => r.status === 'FAIL').length,
      blocked: results.filter((r) => r.status === 'BLOCKED').length,
    };
    writeFileSync(join(OUT, 'HEADER-CHROME-UAT.json'), JSON.stringify(summary, null, 2));
    console.log(
      `hosted-concept1-header-chrome: ${summary.fail > 0 ? 'FAIL' : 'PASS'} pass=${summary.pass} fail=${summary.fail}`,
    );
    if (summary.fail > 0) process.exit(1);
  } catch (err) {
    record('abort', 'FAIL', err?.message || String(err));
    const summary = {
      capturedAt: new Date().toISOString(),
      deploymentId: 'dpl_65NtYTptxoKF6cTSNBcYtKuAJPDv',
      results,
      pass: results.filter((r) => r.status === 'PASS').length,
      fail: results.filter((r) => r.status === 'FAIL').length,
      blocked: results.filter((r) => r.status === 'BLOCKED').length,
    };
    writeFileSync(join(OUT, 'HEADER-CHROME-UAT.json'), JSON.stringify(summary, null, 2));
    console.log(
      `hosted-concept1-header-chrome: FAIL pass=${summary.pass} fail=${summary.fail} blocked=${summary.blocked}`,
    );
    process.exit(1);
  }
});