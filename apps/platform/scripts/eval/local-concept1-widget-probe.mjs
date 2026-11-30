#!/usr/bin/env node
/**
 * Concept 1 widget customisation — focused local probe (single interactions, no retry loops).
 * Requires a static server on the repo root (`npx serve -l 3100 .`).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const BASE = (process.env.C1_PROBE_BASE || 'http://localhost:3100').replace(/\/$/, '');
const URL = `${BASE}/design-lab/regulatory-intelligence/index.html#/dashboard-concepts/1`;
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `concept1-widget-probe-${new Date().toISOString().slice(0, 10)}`);
const HARD_TIMEOUT_MS = Number(process.env.C1_PROBE_TIMEOUT_MS || 180_000);

mkdirSync(OUT, { recursive: true });
const results = [];
const record = (id, ok, detail = '') => results.push({ id, status: ok ? 'PASS' : 'FAIL', detail });

const hardTimer = setTimeout(() => {
  console.error('local-concept1-widget-probe: HARD TIMEOUT');
  process.exit(2);
}, HARD_TIMEOUT_MS);

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(String(e?.message || e)));
  const failedUrls = [];
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) consoleErrors.push(m.text());
  });
  page.on('response', (res) => {
    if (res.status() >= 400) failedUrls.push(`${res.status()} ${res.url().replace(BASE, '')}`);
  });

  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-c1-grid]', { timeout: 60_000 });
  await page.waitForTimeout(1500);

  const header = await page.evaluate(() => {
    const vis = (el) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.width >= 8 && r.height >= 8 && getComputedStyle(el).visibility !== 'hidden';
    };
    return {
      bell: vis(document.querySelector('#c1-chrome-notifications button, #c1-chrome-notifications')),
      customize: vis(document.querySelector('#c1-chrome-customize [data-c1-customize-open]')),
      kpis: document.querySelectorAll('[data-c1-kpi-journey] a').length,
      widgets: document.querySelectorAll('[data-c1-layout-id]').length,
    };
  });
  record('direct-load-bell', header.bell, JSON.stringify(header));
  record('direct-load-customize-icon', header.customize);
  record('kpi-eight', header.kpis === 8, `kpis=${header.kpis}`);

  const idle = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let mutations = 0;
        const obs = new MutationObserver((list) => {
          mutations += list.length;
        });
        obs.observe(document.getElementById('ri-main') || document.body, { childList: true, subtree: true });
        setTimeout(() => {
          obs.disconnect();
          resolve(mutations);
        }, 3000);
      }),
  );
  record('idle-no-repaint-loop', idle < 20, `childList mutations in 3s idle=${idle}`);

  await page.locator('#c1-chrome-customize [data-c1-customize-open]').click();
  await page.waitForSelector('aside[data-c1-widget-lib]', { timeout: 10_000 });
  await page.waitForTimeout(300);
  const drawer = await page.evaluate(() => {
    const pr = document.getElementById('c1-widget-lib-portal')?.getBoundingClientRect();
    const cr = document.querySelector('.ri-chrome')?.getBoundingClientRect();
    const ar = document.querySelector('aside[data-c1-widget-lib]')?.getBoundingClientRect();
    return {
      gap: pr && cr ? Math.round(pr.top - cr.bottom) : null,
      right: ar ? Math.round(window.innerWidth - ar.right) : null,
      bottom: ar ? Math.round(window.innerHeight - ar.bottom) : null,
      width: ar ? Math.round(ar.width) : null,
    };
  });
  record('drawer-position', drawer.gap !== null && Math.abs(drawer.gap) <= 2 && drawer.right === 0 && drawer.bottom === 0, JSON.stringify(drawer));
  await page.screenshot({ path: join(OUT, '01-edit-expanded.png') });

  const clearance = () =>
    page.evaluate(() => {
      const lib = document.querySelector('aside[data-c1-widget-lib]')?.getBoundingClientRect();
      const items = [...document.querySelectorAll('[data-c1-layout-id]')].map((el) => el.getBoundingClientRect());
      const kpis = [...document.querySelectorAll('[data-c1-kpi-journey] a')].map((el) => el.getBoundingClientRect());
      const maxRight = Math.max(...items.map((r) => r.right), ...kpis.map((r) => r.right));
      const blocked = [...document.querySelectorAll('[data-c1-resize-widget], [data-c1-remove-widget]')].filter((btn) => {
        const r = btn.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return false;
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return hit !== btn && !btn.contains(hit);
      }).length;
      return { libLeft: Math.round(lib?.left || 0), maxRight: Math.round(maxRight), blocked };
    });
  const clearExpanded = await clearance();
  record('drawer-clears-widgets-expanded', clearExpanded.maxRight <= clearExpanded.libLeft && clearExpanded.blocked === 0, JSON.stringify(clearExpanded));

  const libState = () =>
    page.evaluate(() => {
      const aside = document.querySelector('aside[data-c1-widget-lib]');
      return {
        ds: document.documentElement.dataset.c1WidgetLib,
        cls: aside?.classList.contains('ri-dash-c1-widget-lib--collapsed') || false,
        width: Math.round(aside?.getBoundingClientRect().width || 0),
      };
    });
  const toggle = page.locator('aside[data-c1-widget-lib] [data-c1-lib-toggle]');
  const s0 = await libState();
  await toggle.click();
  await page.waitForTimeout(400);
  const s1 = await libState();
  record('lib-collapse-single-click', s1.ds === 'collapsed' && s1.cls && s1.width < 100, `${JSON.stringify(s0)} -> ${JSON.stringify(s1)}`);
  await page.screenshot({ path: join(OUT, '02-edit-collapsed.png') });
  const clearCollapsed = await clearance();
  record('drawer-clears-widgets-collapsed', clearCollapsed.maxRight <= clearCollapsed.libLeft && clearCollapsed.blocked === 0, JSON.stringify(clearCollapsed));
  await toggle.click();
  await page.waitForTimeout(400);
  const s2 = await libState();
  record('lib-expand-single-click', s2.ds === 'expanded' && !s2.cls && s2.width > 200, JSON.stringify(s2));

  await page.locator('[data-c1-lib-search]').click();
  await page.keyboard.type('Expo', { delay: 60 });
  await page.waitForTimeout(300);
  const search = await page.evaluate(() => {
    const el = document.querySelector('[data-c1-lib-search]');
    return {
      value: el?.value,
      focused: document.activeElement === el,
      rows: document.querySelectorAll('[data-c1-lib-widget]').length,
    };
  });
  record('lib-search-typing', search.value === 'Expo' && search.focused, JSON.stringify(search));

  await toggle.click();
  await page.waitForTimeout(300);
  await toggle.click();
  await page.waitForTimeout(300);
  const searchAfterToggle = await page.evaluate(() => document.querySelector('[data-c1-lib-search]')?.value);
  await page.locator('[data-c1-lib-search]').fill('');
  await page.waitForTimeout(200);
  record('lib-toggle-keeps-search', searchAfterToggle === 'Expo', `value=${searchAfterToggle}`);

  const gapProbe = () =>
    page.evaluate(() => {
      const raw = sessionStorage.getItem('forgeniq-c1-edit-draft-v1');
      const items = raw ? JSON.parse(raw).items || [] : [];
      const occ = new Set();
      let maxRow = 0;
      for (const it of items) {
        for (let r = it.row; r < it.row + (it.rowSpan || 1); r += 1) {
          for (let c = it.col; c < it.col + (it.colSpan || 4); c += 1) occ.add(`${r}:${c}`);
        }
        maxRow = Math.max(maxRow, it.row + (it.rowSpan || 1) - 1);
      }
      let emptyRows = 0;
      for (let r = 1; r <= maxRow; r += 1) {
        let any = false;
        for (let c = 1; c <= 12; c += 1) if (occ.has(`${r}:${c}`)) any = true;
        if (!any) emptyRows += 1;
      }
      return { count: items.length, maxRow, emptyRows };
    });
  const before = await gapProbe();
  await page.locator('[data-c1-layout-id] [data-c1-remove-widget]').first().click();
  await page.waitForTimeout(400);
  const afterRemove = await gapProbe();
  record('gap-fill-after-remove', afterRemove.count === before.count - 1 && afterRemove.emptyRows === 0, `${JSON.stringify(before)} -> ${JSON.stringify(afterRemove)}`);

  const ids = await page.$$eval('[data-c1-layout-id]', (els) => els.map((e) => e.getAttribute('data-c1-layout-id')));
  const draftPos = (id) =>
    page.evaluate((lid) => {
      const raw = sessionStorage.getItem('forgeniq-c1-edit-draft-v1');
      const it = raw ? (JSON.parse(raw).items || []).find((x) => x.id === lid) : null;
      return it ? `${it.col},${it.row},${it.colSpan},${it.rowSpan}` : null;
    }, id);
  const srcId = ids[0];
  const dstId = ids[2];
  const srcBefore = await draftPos(srcId);
  const dstBefore = await draftPos(dstId);
  const hb = await page.locator(`[data-c1-layout-id="${srcId}"] [data-c1-drag-handle]`).boundingBox();
  const tb = await page.locator(`[data-c1-layout-id="${dstId}"]`).boundingBox();
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.mouse.move(hb.x + 30, hb.y + 30, { steps: 5 });
  await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const srcAfter = await draftPos(srcId);
  const afterMove = await gapProbe();
  record(
    'drag-move-widget',
    srcAfter === dstBefore && afterMove.emptyRows === 0,
    `${srcId}: ${srcBefore} -> ${srcAfter} (target slot ${dstBefore}) ${JSON.stringify(afterMove)}`,
  );

  const resizeId = ids[1];
  const rBefore = await draftPos(resizeId);
  await page.locator(`[data-c1-layout-id="${resizeId}"] [data-c1-resize-widget]`).click();
  await page.waitForTimeout(300);
  await page.locator(`[data-c1-layout-id="${resizeId}"] [data-c1-resize-row]`).click();
  await page.waitForTimeout(300);
  const rAfter = await draftPos(resizeId);
  const afterResize = await gapProbe();
  record('resize-widget', rBefore !== rAfter && afterResize.emptyRows === 0, `${resizeId}: ${rBefore} -> ${rAfter} ${JSON.stringify(afterResize)}`);
  await page.screenshot({ path: join(OUT, '03-edited-layout.png') });

  const libDrag = page.locator('aside[data-c1-widget-lib] [data-c1-lib-drag][draggable="true"]').first();
  const countBeforeLibDrag = await page.locator('[data-c1-layout-id]').count();
  await libDrag.dragTo(page.locator('[data-c1-grid]'), { timeout: 10_000 }).catch((e) => consoleErrors.push(`libDrag: ${e.message}`));
  await page.waitForTimeout(500);
  const countAfterLibDrag = await page.locator('[data-c1-layout-id]').count();
  record('drag-from-library', countAfterLibDrag === countBeforeLibDrag + 1, `${countBeforeLibDrag} -> ${countAfterLibDrag}`);

  await page.evaluate(() => {
    const old = document.getElementById('ri-main');
    old.replaceWith(old.cloneNode(false));
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    requestAnimationFrame(() => document.dispatchEvent(new CustomEvent('ri-chrome-rendered')));
  });
  await page.waitForTimeout(1500);
  const afterRemount = await page.evaluate(() => ({
    edit: document.documentElement.dataset.c1DashboardEdit,
    handles: document.querySelectorAll('[data-c1-drag-handle]').length,
    widgets: document.querySelectorAll('[data-c1-layout-id]').length,
    aside: Boolean(document.querySelector('aside[data-c1-widget-lib]')),
  }));
  record(
    'edit-survives-shell-remount',
    afterRemount.edit === '1' && afterRemount.aside && afterRemount.widgets === countAfterLibDrag && afterRemount.handles === countAfterLibDrag,
    JSON.stringify(afterRemount),
  );
  const remountIdle = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let n = 0;
        const obs = new MutationObserver((l) => {
          n += l.length;
        });
        obs.observe(document.getElementById('ri-main'), { childList: true, subtree: true });
        setTimeout(() => {
          obs.disconnect();
          resolve(n);
        }, 2000);
      }),
  );
  record('edit-idle-after-remount', remountIdle < 20, `childList mutations in 2s=${remountIdle}`);

  await page.locator('[data-c1-edit-cancel]').click();
  await page.waitForTimeout(400);
  const afterCancel = await page.evaluate(() => ({
    edit: document.documentElement.dataset.c1DashboardEdit,
    aside: Boolean(document.querySelector('aside[data-c1-widget-lib]')),
    widgets: document.querySelectorAll('[data-c1-layout-id]').length,
    saved: Object.keys(localStorage).some((k) => k.startsWith('forgeniq-c1-dashboard-layout-v1:') && !k.endsWith(':lib')),
  }));
  record('cancel-discards', !afterCancel.edit && !afterCancel.aside && afterCancel.widgets === header.widgets && !afterCancel.saved, JSON.stringify(afterCancel));

  await page.locator('#c1-chrome-customize [data-c1-customize-open]').click();
  await page.waitForSelector('aside[data-c1-widget-lib]', { timeout: 10_000 });
  await page.locator('[data-c1-layout-id] [data-c1-remove-widget]').first().click();
  await page.waitForTimeout(300);
  await page.locator('[data-c1-edit-reset]').click();
  await page.waitForTimeout(300);
  const afterReset = await page.locator('[data-c1-layout-id]').count();
  record('reset-default', afterReset === header.widgets, `widgets=${afterReset}`);

  await page.locator('[data-c1-layout-id] [data-c1-remove-widget]').first().click();
  await page.waitForTimeout(300);
  const doneCount = await page.locator('[data-c1-layout-id]').count();
  await page.locator('[data-c1-edit-done]').click();
  await page.waitForTimeout(400);
  const afterDone = await page.evaluate(() => ({
    edit: document.documentElement.dataset.c1DashboardEdit,
    aside: Boolean(document.querySelector('aside[data-c1-widget-lib]')),
    widgets: document.querySelectorAll('[data-c1-layout-id]').length,
  }));
  record('done-saves', !afterDone.edit && !afterDone.aside && afterDone.widgets === doneCount, JSON.stringify(afterDone));

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-c1-grid]', { timeout: 60_000 });
  await page.waitForTimeout(800);
  const afterReload = await page.evaluate(() => ({
    widgets: document.querySelectorAll('[data-c1-layout-id]').length,
    edit: document.documentElement.dataset.c1DashboardEdit,
    customize: Boolean(document.querySelector('#c1-chrome-customize [data-c1-customize-open]')),
    bell: Boolean(document.getElementById('c1-chrome-notifications')),
  }));
  record('persistence-after-reload', afterReload.widgets === doneCount && !afterReload.edit, JSON.stringify(afterReload));
  record('reload-header-icons', afterReload.customize && afterReload.bell);

  const perf = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    return {
      domContentLoadedMs: Math.round(nav?.domContentLoadedEventEnd || 0),
      loadMs: Math.round(nav?.loadEventEnd || 0),
      domNodes: document.getElementsByTagName('*').length,
    };
  });
  record('perf-snapshot', true, JSON.stringify(perf));
  record('no-page-errors', consoleErrors.length === 0, consoleErrors.slice(0, 5).join(' | '));
  const localOnly = failedUrls.filter((u) => /\/api\//.test(u));
  const assetMisses = [...new Set(failedUrls.filter((u) => !localOnly.includes(u)))];
  record('no-missing-assets', assetMisses.length === 0, assetMisses.slice(0, 8).join(' | '));
  record('local-api-unavailable-info', true, [...new Set(localOnly)].slice(0, 5).join(' | '));
} catch (err) {
  record('probe-abort', false, err?.message || String(err));
} finally {
  await browser.close();
  clearTimeout(hardTimer);
}

const fail = results.filter((r) => r.status === 'FAIL').length;
writeFileSync(join(OUT, 'PROBE-RESULT.json'), JSON.stringify({ capturedAt: new Date().toISOString(), url: URL, results }, null, 2));
for (const r of results) console.log(`${r.status} ${r.id} ${r.detail}`);
console.log(`local-concept1-widget-probe: ${fail ? 'FAIL' : 'PASS'} pass=${results.length - fail} fail=${fail}`);
process.exit(fail ? 1 : 0);
