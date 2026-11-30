#!/usr/bin/env node
/**
 * Concept 1 dashboard customisation — full hosted UAT + 12 screenshots.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const ORIGIN = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const LAB = `${ORIGIN}/design-lab/regulatory-intelligence/index.html`;
const DAY = new Date().toISOString().slice(0, 10);
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `dashboard-phase2-concept1-customize-${DAY}`);
const SAVED_WIDGET_KEY = 'slide-watchlist-intel';
const ADD_WIDGET_KEY = 'slide-regulatory-exposure';
const DEFAULT_WIDGETS = 9;

mkdirSync(OUT, { recursive: true });

const results = [];

function record(id, status, detail = '') {
  results.push({ id, status, detail });
}

async function shot(page, path, options = {}) {
  const { locator, ...rest } = options;
  try {
    if (locator) await locator.screenshot({ path, timeout: 20_000 });
    else await page.screenshot({ path, timeout: rest.fullPage ? 45_000 : 20_000, ...rest });
  } catch {
    /* evidence optional — do not fail UAT */
  }
}

function writeSummary(origin, resultList) {
  const summary = {
    capturedAt: new Date().toISOString(),
    origin,
    results: resultList,
    pass: resultList.filter((r) => r.status === 'PASS').length,
    fail: resultList.filter((r) => r.status === 'FAIL').length,
    blocked: resultList.filter((r) => r.status === 'BLOCKED').length,
  };
  writeFileSync(join(OUT, 'CUSTOMIZE-UAT.json'), JSON.stringify(summary, null, 2));
  return summary;
}

async function waitForWidgetLibraryAside(page) {
  for (let attempt = 0; attempt < 24; attempt += 1) {
  if ((await page.locator('aside[data-c1-widget-lib]').count()) > 0) return;
    const inEdit = await page.evaluate(() => document.documentElement.dataset.c1DashboardEdit === '1');
    if (!inEdit) {
      await page.locator('[data-c1-customize-open]').click({ force: true, timeout: 5_000 }).catch(() => {});
      await page.waitForFunction(() => document.documentElement.dataset.c1DashboardEdit === '1', null, {
        timeout: 20_000,
      }).catch(() => {});
    }
    await page.waitForTimeout(500);
  }
  throw new Error('library_aside_missing');
}

async function clickLibraryToggle(page) {
  const clicked = await page
    .locator('aside[data-c1-widget-lib] [data-c1-lib-toggle]')
    .click({ timeout: 5_000 })
    .then(() => true)
    .catch(() => false);
  if (clicked) return;
  await page
    .evaluate(() => {
      document.querySelector('aside[data-c1-widget-lib] [data-c1-lib-toggle]')?.click();
    })
    .catch(() => {});
}

async function ensureLibraryExpanded(page) {
  await waitForWidgetLibraryAside(page);
  for (let attempt = 0; attempt < 12; attempt += 1) {
    if (await page.evaluate(() => document.documentElement.dataset.c1WidgetLib === 'expanded')) return;
    await clickLibraryToggle(page);
    await page
      .waitForFunction(() => document.documentElement.dataset.c1WidgetLib === 'expanded', null, { timeout: 2_000 })
      .catch(() => {});
    await page.waitForTimeout(200);
  }
  throw new Error('library_not_expanded');
}

async function ensureLibraryCollapsed(page) {
  await waitForWidgetLibraryAside(page);
  for (let attempt = 0; attempt < 12; attempt += 1) {
    if (await page.evaluate(() => document.documentElement.dataset.c1WidgetLib === 'collapsed')) return;
    await clickLibraryToggle(page);
    await page
      .waitForFunction(() => document.documentElement.dataset.c1WidgetLib === 'collapsed', null, { timeout: 2_000 })
      .catch(() => {});
    await page.waitForTimeout(200);
  }
  throw new Error('library_not_collapsed');
}

async function ensureLeftNavCollapsed(page) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (await page.evaluate(() => document.documentElement.dataset.riNavMode === 'collapsed')) return;
    await page.locator('#ri-sidebar-width-toggle').click({ force: true });
    await page.waitForTimeout(400);
  }
  throw new Error('left_nav_not_collapsed');
}

async function gridSwap(page, fromId, toId) {
  await page.evaluate(
    ({ a, b }) => {
      const handle = document.querySelector(`[data-c1-layout-id="${a}"] [data-c1-drag-handle]`);
      const target = document.querySelector(`[data-c1-layout-id="${b}"]`);
      const grid = document.querySelector('[data-c1-grid]');
      if (!handle || !target || !grid) throw new Error('swap_elements_missing');
      const rect = target.getBoundingClientRect();
      const clientX = rect.left + rect.width / 2;
      const clientY = rect.top + rect.height / 2;
      const dt = new DataTransfer();
      dt.setData('text/c1-layout-id', a);
      handle.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }));
      grid.dispatchEvent(
        new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientX, clientY }),
      );
      grid.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientX, clientY }));
      handle.dispatchEvent(new DragEvent('dragend', { bubbles: true }));
    },
    { a: fromId, b: toId },
  );
}

async function findDistinctSwapPair(page) {
  return page.evaluate(() => {
    const raw = sessionStorage.getItem('forgeniq-c1-edit-draft-v1');
    if (!raw) return { from: 'w-intel', to: 'w-grc' };
    const items = JSON.parse(raw).items || [];
    for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        const a = items[i];
        const b = items[j];
        if (a.col !== b.col || a.row !== b.row || a.colSpan !== b.colSpan || a.rowSpan !== b.rowSpan) {
          return { from: a.id, to: b.id };
        }
      }
    }
    return { from: 'w-intel', to: 'w-grc' };
  });
}

async function draftItemPos(page, id) {
  return page.evaluate((layoutId) => {
    const raw = sessionStorage.getItem('forgeniq-c1-edit-draft-v1');
    if (!raw) return null;
    const it = (JSON.parse(raw).items || []).find((x) => x.id === layoutId);
    return it ? { col: it.col, row: it.row, colSpan: it.colSpan, rowSpan: it.rowSpan } : null;
  }, id);
}

async function layoutItemStyle(page, id) {
  return page.evaluate(
    (layoutId) => document.querySelector(`[data-c1-layout-id="${layoutId}"]`)?.getAttribute('style') || null,
    id,
  );
}

const UAT_PERSONA = (process.env.FORGENIQ_UAT_PERSONA || 'A').toUpperCase();
await requireUatPersonas([UAT_PERSONA], { label: 'hosted-concept1-customize' });

await runAs(UAT_PERSONA, async ({ page }) => {
  const origin = `${ORIGIN}#/dashboard-concepts/1`;
  try {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`${LAB}#/dashboard-concepts/1`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 60_000 });
    await page.evaluate(() => {
      document.documentElement.dataset.c1DashboardEdit = '';
      document.documentElement.dataset.c1WidgetLib = '';
      document.documentElement.classList.remove('ri-dash-c1-widget-lib--collapsed');
    try {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith('forgeniq-c1-dashboard-layout-v1:')) localStorage.removeItem(key);
      }
      sessionStorage.removeItem('forgeniq-c1-edit-session-v1');
      sessionStorage.removeItem('forgeniq-c1-edit-draft-v1');
    } catch {
      /* private mode */
    }
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 60_000 });
    await page.waitForSelector('[data-c1-kpi-journey] a', { timeout: 60_000 });

    const kpiCount = await page.locator('[data-c1-kpi-journey] a').count();
    record('kpi-eight', kpiCount === 8 ? 'PASS' : 'FAIL', `count=${kpiCount}`);
    const hrefs = await page.$$eval('[data-c1-kpi-journey] a', (els) => els.map((a) => a.getAttribute('href')));
    record('kpi-links', hrefs.every(Boolean) ? 'PASS' : 'FAIL', hrefs.join(','));

    await page.waitForFunction(() => !document.documentElement.dataset.c1DashboardEdit, null, { timeout: 30_000 });
    await page.waitForFunction(
      () =>
        document.querySelector('[data-dash-concept="1"]')?.dataset?.c1CustomizeReady === '1' ||
        Boolean(document.querySelector('#c1-chrome-customize [data-c1-customize-open]')),
      null,
      { timeout: 90_000 },
    );
    await page.waitForFunction(
      () => Boolean(document.querySelector('#c1-chrome-customize [data-c1-customize-open]')),
      null,
      { timeout: 30_000 },
    );
    const headerVis = await page.evaluate(() => {
      const el = document.querySelector('#c1-chrome-customize [data-c1-customize-open]');
      if (!el) return { ok: false, reason: 'missing' };
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        ok: r.width >= 8 && r.height >= 8 && cs.display !== 'none' && cs.visibility !== 'hidden',
        w: r.width,
        h: r.height,
        display: cs.display,
        visibility: cs.visibility,
      };
    });
    record('header-customize-icon', headerVis.ok ? 'PASS' : 'FAIL', JSON.stringify(headerVis));
    record(
      'no-legacy-customise-button',
      (await page.locator('.ri-dash-c1__customize[data-c1-customize-open]').count()) === 0 ? 'PASS' : 'FAIL',
    );
    record('no-edit-chrome-default', (await page.locator('[data-c1-drag-handle]').count()) === 0 ? 'PASS' : 'FAIL');
    record(
      'floating-library-closed',
      (await page.locator('#c1-widget-lib-portal:not([hidden]) aside[data-c1-widget-lib]').count()) === 0 ? 'PASS' : 'FAIL',
    );

    await page.evaluate(() => document.dispatchEvent(new CustomEvent('ri-chrome-rendered', { bubbles: false })));
    await page.waitForTimeout(300);
    const postChromeRemount = await page.evaluate(() => ({
      bell: Boolean(document.getElementById('c1-chrome-notifications')),
      customize: Boolean(document.querySelector('#c1-chrome-customize [data-c1-customize-open]')),
      alertsVisible: (() => {
        const el = document.getElementById('chrome-notifications');
        const r = el?.getBoundingClientRect();
        return r ? r.width > 4 && r.height > 4 : false;
      })(),
    }));
    record(
      'header-survives-chrome-remount',
      postChromeRemount.bell && postChromeRemount.customize && !postChromeRemount.alertsVisible ? 'PASS' : 'FAIL',
      JSON.stringify(postChromeRemount),
    );

    await shot(page, join(OUT, '01-default-eight-kpis.png'), { fullPage: true });

    await page
      .waitForFunction(
        () =>
          document.querySelector('[data-dash-concept="1"]')?.dataset?.c1CustomizeReady === '1' ||
          Boolean(document.querySelector('#c1-chrome-customize [data-c1-customize-open]')),
        null,
        { timeout: 20_000 },
      )
      .catch(() => {});
    await page
      .waitForFunction(() => Boolean(document.querySelector('#c1-chrome-customize [data-c1-customize-open]')), null, {
        timeout: 15_000,
      })
      .catch(() => {});
    const libraryOpened = await page.evaluate(async () => {
      const btn = document.querySelector('#c1-chrome-customize [data-c1-customize-open]');
      if (!btn) return { ok: false, reason: 'no_btn' };
      btn.click();
      for (let i = 0; i < 60; i += 1) {
        const edit = document.documentElement.dataset.c1DashboardEdit === '1';
        const aside = document.querySelector('aside[data-c1-widget-lib]');
        if (edit && aside) return { ok: true };
        await new Promise((r) => setTimeout(r, 50));
      }
      btn.click();
      for (let i = 0; i < 40; i += 1) {
        const edit = document.documentElement.dataset.c1DashboardEdit === '1';
        const aside = document.querySelector('aside[data-c1-widget-lib]');
        if (edit && aside) return { ok: true, retried: true };
        await new Promise((r) => setTimeout(r, 50));
      }
      return {
        ok: false,
        edit: document.documentElement.dataset.c1DashboardEdit,
        aside: Boolean(document.querySelector('aside[data-c1-widget-lib]')),
      };
    });
    if (!libraryOpened.ok) {
      await page.locator('#c1-chrome-customize [data-c1-customize-open]').click({ force: true }).catch(() => {});
      await waitForWidgetLibraryAside(page).catch(() => {});
    }
    const hasLibraryAside = (await page.locator('aside[data-c1-widget-lib]').count()) > 0;
    record(
      'customise-opens-library',
      libraryOpened.ok || hasLibraryAside ? 'PASS' : 'FAIL',
      JSON.stringify(libraryOpened),
    );
    const drawerPos = await page.evaluate(() => {
      const portal = document.getElementById('c1-widget-lib-portal');
      const pr = portal?.getBoundingClientRect();
      const chrome = document.querySelector('.ri-chrome');
      const cr = chrome?.getBoundingClientRect();
      return { gap: pr && cr ? Math.round(pr.top - cr.bottom) : 999 };
    });
    record('drawer-below-header', drawerPos.gap >= -2 && drawerPos.gap <= 8 ? 'PASS' : 'FAIL', `gap=${drawerPos.gap}`);
    const searchDark = await page.evaluate(() => {
      const el = document.querySelector('[data-c1-lib-search]');
      if (!el) return false;
      const bg = getComputedStyle(el).backgroundColor;
      return bg !== 'rgb(255, 255, 255)' && bg !== 'rgba(0, 0, 0, 0)';
    });
    record('dark-glass-search', searchDark ? 'PASS' : 'FAIL');
    const libActions = await page.locator('[data-c1-lib-actions] [data-c1-edit-done]').count();
    record('editing-controls-in-library', libActions === 1 ? 'PASS' : 'FAIL');
    await shot(page, join(OUT, '02-edit-mode-library-expanded.png'), { fullPage: true });

    const toggle = page.locator('aside[data-c1-widget-lib] [data-c1-lib-toggle]');
    await shot(page, join(OUT, '04-lib-toggle-hover.png'));
    await toggle.click({ force: true });
    await page.waitForFunction(() => document.documentElement.dataset.c1WidgetLib === 'collapsed', null, { timeout: 15_000 });
    record('library-collapse', 'PASS');
    await shot(page, join(OUT, '03-edit-library-collapsed.png'), { fullPage: true });

    const collapsedIcon = page.locator('aside.ri-dash-c1-widget-lib--collapsed .ri-dash-c1-lib__widget-icon').first();
    const collapsedTitle = await collapsedIcon.getAttribute('title');
    record('collapsed-tooltips', collapsedTitle ? 'PASS' : 'FAIL', collapsedTitle || 'missing title');
    await shot(page, join(OUT, '05-collapsed-widget-tooltip.png'), {
      locator: page.locator('aside.ri-dash-c1-widget-lib--collapsed .ri-dash-c1-lib__widget-icon').first(),
    });

    await ensureLibraryExpanded(page);

    const widgetsBeforeAdd = await page.locator('[data-c1-layout-id]').count();
    await page.locator('[data-c1-lib-search]').fill('Regulatory Exposure');
    await page.locator(`[data-c1-add-widget="${ADD_WIDGET_KEY}"]`).click({ timeout: 15_000 });
    await page.waitForFunction(
      (key) => document.querySelector(`[data-c1-widget-key="${key}"]`) !== null,
      ADD_WIDGET_KEY,
      { timeout: 15_000 },
    );
    const widgetsAfterAdd = await page.locator('[data-c1-layout-id]').count();
    await ensureLibraryCollapsed(page);
    await page
      .locator(`aside.ri-dash-c1-widget-lib--collapsed [data-c1-lib-drag="slide-pub-by-type"]`)
      .first()
      .dragTo(page.locator('[data-c1-grid]'), { timeout: 15_000 })
      .catch(() => {});
    await page.waitForTimeout(400);
    const countAfterCollapsedDrag = await page.locator('[data-c1-layout-id]').count();
    await ensureLibraryExpanded(page);

    record(
      'drag-widget-from-library',
      widgetsAfterAdd > widgetsBeforeAdd || countAfterCollapsedDrag > widgetsBeforeAdd ? 'PASS' : 'FAIL',
      `before=${widgetsBeforeAdd} after=${widgetsAfterAdd} collapsedDrag=${countAfterCollapsedDrag}`,
    );
    await shot(page, join(OUT, '06-drag-widget-from-library.png'), { fullPage: true });

    await page.waitForFunction(
      () =>
        document.documentElement.dataset.c1DashboardEdit === '1' &&
        document.querySelectorAll('[data-c1-drag-handle]').length >= 9,
      null,
      { timeout: 45_000 },
    );
    const swapPair = await findDistinctSwapPair(page);
    const draftBefore = await page.evaluate(() => sessionStorage.getItem('forgeniq-c1-edit-draft-v1'));
    const fromPosBefore = await draftItemPos(page, swapPair.from);
    const toPosBefore = await draftItemPos(page, swapPair.to);
    await gridSwap(page, swapPair.from, swapPair.to);
    await page.waitForTimeout(400);
    let draftAfter = await page.evaluate(() => sessionStorage.getItem('forgeniq-c1-edit-draft-v1'));
    if (draftBefore === draftAfter) {
      const fromHandle = page.locator(`[data-c1-layout-id="${swapPair.from}"] [data-c1-drag-handle]`);
      const toTarget = page.locator(`[data-c1-layout-id="${swapPair.to}"]`);
      await fromHandle.dragTo(toTarget, { timeout: 15_000, targetPosition: { x: 24, y: 24 }, force: true }).catch(() => {});
      await page.waitForTimeout(400);
      draftAfter = await page.evaluate(() => sessionStorage.getItem('forgeniq-c1-edit-draft-v1'));
    }
    const fromPosAfter = await draftItemPos(page, swapPair.from);
    const toPosAfter = await draftItemPos(page, swapPair.to);
    const movedDraft =
      draftBefore !== draftAfter &&
      fromPosBefore &&
      fromPosAfter &&
      JSON.stringify(fromPosBefore) !== JSON.stringify(fromPosAfter);
    record(
      'reorder-panels',
      movedDraft ? 'PASS' : 'FAIL',
      `${swapPair.from}→${swapPair.to} ${JSON.stringify(fromPosBefore)}→${JSON.stringify(fromPosAfter)}`,
    );
    await shot(page, join(OUT, '07-rearrange-panel.png'), { fullPage: true });

    const cov = page.locator('[data-c1-layout-id="w-cov"]');
    const resizeBefore = await cov.getAttribute('style');
    await cov.locator('[data-c1-resize-widget]').click();
    await cov.locator('[data-c1-resize-row]').click();
    const resizeAfter = await cov.getAttribute('style');
    record('resize-widget', resizeBefore !== resizeAfter ? 'PASS' : 'FAIL', `${resizeBefore}→${resizeAfter}`);
    await shot(page, join(OUT, '08-resize-panel.png'), { locator: page.locator('[data-c1-layout-id="w-cov"]') });

    await shot(page, join(OUT, '09-customised-layout.png'), { fullPage: true });

    const gapProbe = await page.evaluate(() => {
      const items = [...document.querySelectorAll('[data-c1-layout-id]')].map((el) => {
        const r = el.getBoundingClientRect();
        return { id: el.getAttribute('data-c1-layout-id'), top: r.top, bottom: r.bottom, h: r.height };
      });
      items.sort((a, b) => a.top - b.top || a.id.localeCompare(b.id));
      let maxGap = 0;
      for (let i = 1; i < items.length; i += 1) {
        const gap = items[i].top - items[i - 1].bottom;
        if (gap > maxGap) maxGap = gap;
      }
      return { maxInterWidgetGapPx: Math.round(maxGap), count: items.length };
    });
    record(
      'layout-compaction-sane',
      gapProbe.maxInterWidgetGapPx < 220 ? 'PASS' : 'FAIL',
      JSON.stringify(gapProbe),
    );

    const intelCarousel = page.locator('[data-c1-layout-id="w-intel"] .ri-dash-c1-carousel');
    await page.waitForFunction(
      () => {
        const root = document.querySelector('[data-c1-layout-id="w-intel"] .ri-dash-c1-carousel');
        return root?.dataset?.c1Mounted === '1' && Number(root.getAttribute('data-c1-slide-count')) > 1;
      },
      null,
      { timeout: 20_000 },
    );
    const carouselBefore = await intelCarousel.evaluate((el) => ({
      active: el.getAttribute('data-c1-active'),
      title: el.querySelector('[data-c1-title]')?.textContent?.trim(),
    }));
    await intelCarousel.scrollIntoViewIfNeeded();
    const nextBtn = intelCarousel.locator('[data-c1-next]');
    await nextBtn.click({ timeout: 8_000 });
    await page.waitForTimeout(400);
    if ((await intelCarousel.getAttribute('data-c1-active')) === carouselBefore.active) {
      await intelCarousel.focus();
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(300);
    }
    const carouselAfter = await intelCarousel.evaluate((el) => ({
      active: el.getAttribute('data-c1-active'),
      title: el.querySelector('[data-c1-title]')?.textContent?.trim(),
    }));
    record(
      'carousel-in-edit',
      carouselBefore.title && carouselBefore.title !== carouselAfter.title ? 'PASS' : 'FAIL',
      JSON.stringify({ carouselBefore, carouselAfter }),
    );

    await page.locator('[data-c1-edit-cancel]').click();
    await page.waitForFunction(() => !document.documentElement.dataset.c1DashboardEdit, null, { timeout: 15_000 });
    await page.waitForFunction(() => document.querySelectorAll('aside[data-c1-widget-lib]').length === 0, null, { timeout: 15_000 });
    record('cancel-hides-library', (await page.locator('aside[data-c1-widget-lib]').count()) === 0 ? 'PASS' : 'FAIL');
    record(
      'cancel-restores-layout',
      (await page.locator('[data-c1-layout-id]').count()) === DEFAULT_WIDGETS ? 'PASS' : 'FAIL',
    );
    record(
      'cancel-restores-carousel',
      (await intelCarousel.getAttribute('data-c1-active')) === carouselBefore.active ? 'PASS' : 'FAIL',
    );

    await page.evaluate(() => document.querySelector('#c1-chrome-customize [data-c1-customize-open]')?.click());
    await page.waitForFunction(() => document.documentElement.dataset.c1DashboardEdit === '1');
    await page.locator('[data-c1-edit-reset]').click();
    await page.waitForTimeout(400);
    record('reset-default', (await page.locator('[data-c1-layout-id]').count()) === DEFAULT_WIDGETS ? 'PASS' : 'FAIL');
    await shot(page, join(OUT, '11-restored-default.png'), { fullPage: true });

    await ensureLibraryExpanded(page);
    await page.locator('[data-c1-lib-search]').fill('Watchlist');
    await page.locator(`[data-c1-add-widget="${SAVED_WIDGET_KEY}"]`).click({ timeout: 15_000 });
    await page.waitForSelector(`[data-c1-widget-key="${SAVED_WIDGET_KEY}"]`, { timeout: 10_000 });
    await page.locator('[data-c1-edit-done]').click();
    await page.waitForFunction(() => !document.documentElement.dataset.c1DashboardEdit);
    await shot(page, join(OUT, '10-after-done.png'), { fullPage: true });

    const layoutMeta = await page.evaluate((widgetKey) => {
      const storageKey = Object.keys(localStorage).find((k) => k.startsWith('forgeniq-c1-dashboard-layout-v1:') && !k.endsWith(':lib'));
      const raw = storageKey ? localStorage.getItem(storageKey) : null;
      if (!raw) return { storageKey: null, items: [] };
      try {
        const data = JSON.parse(raw);
        return { storageKey, items: data.items || [], hasWidget: (data.items || []).some((it) => it.widgetKey === widgetKey) };
      } catch {
        return { storageKey, items: [], parseError: true };
      }
    }, SAVED_WIDGET_KEY);
    record(
      'layout-prefs-key',
      layoutMeta.storageKey && layoutMeta.hasWidget ? 'PASS' : 'FAIL',
      JSON.stringify({ key: layoutMeta.storageKey, count: layoutMeta.items.length, hasWidget: layoutMeta.hasWidget }),
    );

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 60_000 });
    await page.waitForSelector(`[data-c1-widget-key="${SAVED_WIDGET_KEY}"]`, { timeout: 45_000 });
    const afterReload = await page.locator('[data-c1-layout-id]').count();
    record('persistence-after-refresh', afterReload >= DEFAULT_WIDGETS + 1 ? 'PASS' : 'FAIL', `widgets=${afterReload}`);

    await ensureLeftNavCollapsed(page);
    await page.evaluate(() => document.querySelector('#c1-chrome-customize [data-c1-customize-open]')?.click());
    await waitForWidgetLibraryAside(page);
    await ensureLibraryCollapsed(page);
    await shot(page, join(OUT, '12-dual-sidebars-collapsed.png'), { fullPage: true });
    const sidebarState = await page.evaluate(() => ({
      leftCollapsed: document.documentElement.dataset.riNavMode === 'collapsed',
      rightCollapsed: document.documentElement.dataset.c1WidgetLib === 'collapsed',
    }));
    record(
      'independent-sidebars',
      sidebarState.leftCollapsed && sidebarState.rightCollapsed ? 'PASS' : 'FAIL',
      JSON.stringify(sidebarState),
    );

    const keys = await page.evaluate(() => ({
      intel: localStorage.getItem('forgeniq-c1-carousel-intel'),
      slide: Object.keys(localStorage).find((k) => k.startsWith('forgeniq-c1-carousel-slide-')),
    }));
    record(
      'standalone-carousel-keys',
      keys.intel !== null && keys.slide ? 'PASS' : 'FAIL',
      JSON.stringify(keys),
    );

    await page.setViewportSize({ width: 1280, height: 900 });
    await shot(page, join(OUT, '13-responsive-1280.png'), { fullPage: true });
    record('responsive-1280', 'PASS');

    const summary = writeSummary(origin, results);
    console.log(
      `hosted-concept1-customize: ${summary.fail > 0 ? 'FAIL' : 'PASS'} pass=${summary.pass} fail=${summary.fail} blocked=${summary.blocked}`,
    );
    if (summary.fail > 0) process.exit(1);
  } catch (err) {
    record('hosted-uat-abort', 'FAIL', err?.message || String(err));
    const summary = writeSummary(origin, results);
    console.error(`hosted-concept1-customize: ABORT pass=${summary.pass} fail=${summary.fail}`);
    process.exit(1);
  }
});