#!/usr/bin/env node
/**
 * Concept 1 widget customisation — focused local probe (single interactions, no retry loops).
 * Gap checks measure rendered widget rectangles, not logical layout coordinates.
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
const HARD_TIMEOUT_MS = Number(process.env.C1_PROBE_TIMEOUT_MS || 240_000);
/** Rendered gutter tolerance: the approved 14px gap plus sub-pixel rounding. */
const GAP_TOLERANCE_PX = 16;
const SETTLE_MS = 450;

mkdirSync(OUT, { recursive: true });
const results = [];
const record = (id, ok, detail = '') => results.push({ id, status: ok ? 'PASS' : 'FAIL', detail });
const measurements = {};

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

  const shot = (name) => page.screenshot({ path: join(OUT, name), fullPage: true }).catch((e) => console.warn(`WARN screenshot ${name}: ${e.message}`));
  const settle = () => page.waitForTimeout(SETTLE_MS);

  /** Rendered boundaries relative to the grid. */
  const boundaries = () =>
    page.evaluate(() => {
      const grid = document.querySelector('[data-c1-grid]');
      if (!grid) return null;
      const g = grid.getBoundingClientRect();
      const els = [...grid.querySelectorAll(':scope > [data-c1-layout-id]')];
      const rects = els.map((el) => {
        const r = el.getBoundingClientRect();
        const p = el.querySelector('.ri-dash-c1-panel');
        return {
          id: el.getAttribute('data-c1-layout-id'),
          key: el.getAttribute('data-c1-widget-key'),
          col: Number(el.getAttribute('data-c1-col')),
          span: Number(el.getAttribute('data-c1-span')),
          l: Math.round(r.left - g.left),
          t: Math.round(r.top - g.top),
          r: Math.round(r.right - g.left),
          b: Math.round(r.bottom - g.top),
          h: Math.round(r.height),
          minH: Math.round(parseFloat(getComputedStyle(el).minHeight) || 0),
          clipped: p ? p.scrollHeight > p.clientHeight + 2 : false,
        };
      });
      const hOverlap = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1;
      const overlaps = [];
      for (let i = 0; i < rects.length; i += 1) {
        for (let j = i + 1; j < rects.length; j += 1) {
          const a = rects[i];
          const b = rects[j];
          if (hOverlap(a, b) && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1) overlaps.push(`${a.key}x${b.key}`);
        }
      }
      const gaps = rects.map((x) => {
        const above = rects.filter((o) => o !== x && o.b <= x.t + 1 && hOverlap(o, x));
        const support = above.length ? Math.max(...above.map((o) => o.b)) : 0;
        return { key: x.key, gapAbove: x.t - support, under: above.length ? above.find((o) => o.b === support).key : 'top' };
      });
      const height = Math.round(g.height);
      const tail = rects.map((x) => ({ key: x.key, below: height - x.b })).filter((x) => x.below > 1);
      return {
        masonry: grid.classList.contains('ri-dash-c1-grid--masonry'),
        width: Math.round(g.width),
        height,
        rects,
        overlaps,
        gaps,
        maxGap: Math.max(0, ...gaps.map((x) => x.gapAbove)),
        clipped: rects.filter((x) => x.clipped).map((x) => x.key),
        tail,
      };
    });

  const checkPacking = async (id, extra = null) => {
    const b = await boundaries();
    measurements[id] = b;
    const ok = b && b.masonry && b.overlaps.length === 0 && b.maxGap <= GAP_TOLERANCE_PX && b.clipped.length === 0;
    const extraOk = extra ? extra(b) : true;
    record(
      id,
      Boolean(ok && extraOk),
      b
        ? `items=${b.rects.length} maxGapAbove=${b.maxGap}px overlaps=${b.overlaps.length} clipped=${b.clipped.join(',') || 0} masonry=${b.masonry}`
        : 'no grid',
    );
    return b;
  };

  const attrIdle = (ms) =>
    page.evaluate(
      (wait) =>
        new Promise((resolve) => {
          let childList = 0;
          let styleWrites = 0;
          const obs = new MutationObserver((list) => {
            for (const m of list) {
              if (m.type === 'childList') childList += 1;
              else styleWrites += 1;
            }
          });
          obs.observe(document.getElementById('ri-main') || document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style', 'class'],
          });
          setTimeout(() => {
            obs.disconnect();
            resolve({ childList, styleWrites });
          }, wait);
        }),
      ms,
    );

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
  await shot('00-default-view.png');
  await checkPacking('default-view-packed');

  const idle = await attrIdle(3000);
  record('idle-stable-after-layout', idle.childList < 20 && idle.styleWrites === 0, JSON.stringify(idle));

  await page.locator('#c1-chrome-customize [data-c1-customize-open]').click();
  await page.waitForSelector('aside[data-c1-widget-lib]', { timeout: 10_000 });
  await settle();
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
  await shot('01-edit-expanded.png');
  await checkPacking('edit-expanded-packed');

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
  await settle();
  const s1 = await libState();
  record('lib-collapse-single-click', s1.ds === 'collapsed' && s1.cls && s1.width < 100, `${JSON.stringify(s0)} -> ${JSON.stringify(s1)}`);
  await shot('02-edit-collapsed.png');
  const clearCollapsed = await clearance();
  record('drawer-clears-widgets-collapsed', clearCollapsed.maxRight <= clearCollapsed.libLeft && clearCollapsed.blocked === 0, JSON.stringify(clearCollapsed));
  const collapsedPack = await checkPacking('reflow-on-library-collapse');
  await toggle.click();
  await settle();
  const s2 = await libState();
  record('lib-expand-single-click', s2.ds === 'expanded' && !s2.cls && s2.width > 200, JSON.stringify(s2));
  const expandedPack = await checkPacking('reflow-on-library-expand');
  record('library-toggle-changes-width', collapsedPack && expandedPack && collapsedPack.width > expandedPack.width, `${collapsedPack?.width} vs ${expandedPack?.width}`);

  await page.locator('[data-c1-lib-search]').click();
  await page.keyboard.type('Expo', { delay: 60 });
  await page.waitForTimeout(300);
  const search = await page.evaluate(() => {
    const el = document.querySelector('[data-c1-lib-search]');
    return { value: el?.value, focused: document.activeElement === el, rows: document.querySelectorAll('[data-c1-lib-widget]').length };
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

  await page.locator('[data-c1-edit-done]').click();
  await settle();
  const layoutKey = await page.evaluate(() =>
    Object.keys(localStorage).find((k) => k.startsWith('forgeniq-c1-dashboard-layout-v1:') && !k.endsWith(':lib')),
  );
  record('layout-key-scoped', Boolean(layoutKey), layoutKey || 'none');

  const seed = async (items) => {
    await page.evaluate(
      ({ key, list }) => {
        localStorage.setItem(key, JSON.stringify({ version: 3, items: list }));
        sessionStorage.clear();
      },
      { key: layoutKey, list: items },
    );
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-c1-grid] [data-c1-layout-id]', { timeout: 60_000 });
    await page.waitForTimeout(1200);
  };
  const triple = (keys) =>
    keys.map((widgetKey, i) => ({ id: `s-${i}`, widgetKey, col: 1 + (i % 3) * 4, row: i + 1, colSpan: 4, rowSpan: 1 }));

  // Scenario A
  await seed(triple(['panel-timeline', 'panel-priority-actions', 'panel-calendar', 'panel-hotspots', 'panel-risk-matrix', 'panel-emerging']));
  await shot('A-after-masonry.png');
  await checkPacking('scenario-A-packed', (b) => {
    const r = Object.fromEntries(b.rects.map((x) => [x.key, x]));
    const cal = r['panel-calendar'];
    const hot = r['panel-hotspots'];
    const risk = r['panel-risk-matrix'];
    const shortCols = r['panel-timeline'].b < cal.b || r['panel-priority-actions'].b < cal.b;
    const upward = (!shortCols || hot.t < cal.b || risk.t < cal.b);
    measurements['scenario-A-detail'] = {
      calendarBottom: cal.b,
      timelineBottom: r['panel-timeline'].b,
      actionsBottom: r['panel-priority-actions'].b,
      hotspotsTop: hot.t,
      heatmapTop: risk.t,
    };
    return upward && hot.t - r['panel-timeline'].b <= GAP_TOLERANCE_PX && risk.t - r['panel-priority-actions'].b <= GAP_TOLERANCE_PX;
  });
  record('scenario-A-hotspots-heatmap-under-short', results.at(-1).status === 'PASS', JSON.stringify(measurements['scenario-A-detail']));

  // Scenario B
  await seed(
    triple([
      'slide-material-changes',
      'slide-compliance-deadlines',
      'panel-reviews-approvals',
      'panel-notifications',
      'slide-obligation-implementation',
      'slide-regulatory-exposure',
    ]),
  );
  await shot('B-after-masonry.png');
  await checkPacking('scenario-B-packed');

  // Viewport change reflow
  await page.setViewportSize({ width: 1440, height: 900 });
  await settle();
  await checkPacking('reflow-on-viewport-1440');
  await shot('B-viewport-1440.png');
  await page.setViewportSize({ width: 1920, height: 1080 });
  await settle();
  await checkPacking('reflow-on-viewport-1920');

  // Scenario C — add several standalone widgets from the library
  await page.locator('#c1-chrome-customize [data-c1-customize-open]').click();
  await page.waitForSelector('aside[data-c1-widget-lib]', { timeout: 10_000 });
  await settle();
  const addKeys = ['slide-reg-change-trend', 'slide-risk-distribution', 'slide-control-effectiveness', 'slide-pub-by-regulator', 'slide-assurance-gaps'];
  for (const k of addKeys) {
    await page.locator(`[data-c1-add-widget="${k}"]`).click();
    await settle();
  }
  const cCount = await page.locator('[data-c1-layout-id]').count();
  record('scenario-C-added', cCount === 6 + addKeys.length, `widgets=${cCount}`);
  await shot('C-after-adds.png');
  await checkPacking('scenario-C-packed');

  const libDrag = page.locator('aside[data-c1-widget-lib] [data-c1-lib-drag="slide-evidence-coverage"]').first();
  await libDrag.dragTo(page.locator('[data-c1-grid]'), { targetPosition: { x: 40, y: 40 }, timeout: 10_000 }).catch((e) => consoleErrors.push(`libDrag: ${e.message}`));
  await settle();
  const afterLibDrag = await page.locator('[data-c1-layout-id]').count();
  record('drag-from-library', afterLibDrag === cCount + 1, `${cCount} -> ${afterLibDrag}`);
  await checkPacking('scenario-C-library-drag-packed');

  // Scenario D — remove, move (with preview), resize
  const draft = () =>
    page.evaluate(() => {
      const raw = sessionStorage.getItem('forgeniq-c1-edit-draft-v1');
      return raw ? JSON.parse(raw).items || [] : [];
    });
  await shot('D-before.png');
  const beforeRemove = await boundaries();
  const victim = beforeRemove.rects.find((x) => x.key === 'panel-notifications') || beforeRemove.rects[0];
  await page.locator(`[data-c1-layout-id="${victim.id}"] [data-c1-remove-widget]`).click();
  await settle();
  await checkPacking('scenario-D-remove-packed', (b) => b.rects.length === beforeRemove.rects.length - 1);

  await page.evaluate(() => {
    const top = document.querySelector('[data-c1-grid]').getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, Math.max(0, top - 200));
  });
  await settle();
  const bMove = await boundaries();
  const mover = bMove.rects.filter((x) => x.col === 1).sort((a, b) => a.t - b.t)[0] || bMove.rects[0];
  const destCol = mover.col === 9 ? 1 : 9;
  const destItems = bMove.rects.filter((x) => x.col === destCol).sort((a, b) => a.t - b.t);
  const anchor = destItems[0];
  const gridBox = await page.locator('[data-c1-grid]').boundingBox();
  const hb = await page.locator(`[data-c1-layout-id="${mover.id}"] [data-c1-drag-handle]`).boundingBox();
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.mouse.move(hb.x + 30, hb.y + 30, { steps: 5 });
  const destX = gridBox.x + ((anchor.l + anchor.r) / 2);
  const destY = gridBox.y + anchor.t + anchor.h * 0.75;
  await page.mouse.move(destX, destY, { steps: 12 });
  await page.waitForTimeout(350);
  const preview = await page.evaluate((id) => {
    const el = document.querySelector(`[data-c1-layout-id="${id}"]`);
    const grid = document.querySelector('[data-c1-grid]');
    return { left: el?.style.left, top: el?.style.top, gridLeft: grid?.getBoundingClientRect().left };
  }, mover.id);
  await shot('D-drag-preview.png');
  await page.mouse.up();
  await settle();
  const moved = (await draft()).find((x) => x.id === mover.id);
  record(
    'scenario-D-drag-preview',
    Boolean(preview.left) && Math.abs(parseFloat(preview.left) - anchor.l) <= 2,
    `preview left=${preview.left} top=${preview.top} target col left=${anchor.l}`,
  );
  await checkPacking('scenario-D-move-packed', () => moved?.col === destCol);
  record('scenario-D-move-between-columns', moved?.col === destCol, `${mover.key}: col ${mover.col} -> ${moved?.col}`);

  const bResize = await boundaries();
  const resizeTarget = bResize.rects.find((x) => x.key.startsWith('slide-')) || bResize.rects[0];
  await page.locator(`[data-c1-layout-id="${resizeTarget.id}"] [data-c1-resize-widget]`).click();
  await settle();
  await page.locator(`[data-c1-layout-id="${resizeTarget.id}"] [data-c1-resize-row]`).click();
  await settle();
  const resized = (await draft()).find((x) => x.id === resizeTarget.id);
  await shot('D-after-resize.png');
  await checkPacking('scenario-D-resize-packed', () => resized && (resized.colSpan !== resizeTarget.span || resized.rowSpan !== 1));
  const editIdle = await attrIdle(2500);
  record('edit-idle-after-changes', editIdle.childList < 20 && editIdle.styleWrites === 0, JSON.stringify(editIdle));

  // Shell remount while editing
  const widgetsBeforeRemount = await page.locator('[data-c1-layout-id]').count();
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
    afterRemount.edit === '1' && afterRemount.aside && afterRemount.widgets === widgetsBeforeRemount && afterRemount.handles === widgetsBeforeRemount,
    JSON.stringify(afterRemount),
  );
  await checkPacking('remount-packed');
  const remountIdle = await attrIdle(2000);
  record('edit-idle-after-remount', remountIdle.childList < 20 && remountIdle.styleWrites === 0, JSON.stringify(remountIdle));

  // Scenario E — save, refresh, reopen
  const savedDraft = await draft();
  await page.locator('[data-c1-edit-done]').click();
  await settle();
  const viewAfterDone = await boundaries();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-c1-grid] [data-c1-layout-id]', { timeout: 60_000 });
  await page.waitForTimeout(1200);
  await shot('E-after-reload.png');
  const reloaded = await checkPacking('scenario-E-reload-packed');
  const sig = (b) => b.rects.map((x) => `${x.id}:${x.col}:${x.span}:${x.minH}:${x.l}:${x.t}`).join('|');
  record('scenario-E-arrangement-persists', sig(reloaded) === sig(viewAfterDone), `widgets=${reloaded.rects.length}`);
  const reloadedPrefs = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), layoutKey);
  const dims = (items) => items.map((x) => `${x.id}:${x.col}:${x.colSpan}:${x.rowSpan}`).sort().join('|');
  record('scenario-E-dimensions-persist', dims(reloadedPrefs.items || []) === dims(savedDraft), `version=${reloadedPrefs.version}`);
  await page.locator('#c1-chrome-customize [data-c1-customize-open]').click();
  await page.waitForSelector('aside[data-c1-widget-lib]', { timeout: 10_000 });
  await settle();
  await shot('E-reopen-edit.png');
  const reopened = await checkPacking('scenario-E-reopen-edit-packed');
  record('scenario-E-reopen-same-widgets', reopened.rects.length === reloaded.rects.length, `widgets=${reopened.rects.length}`);

  // Cancel and reset
  await page.locator('[data-c1-layout-id] [data-c1-remove-widget]').first().click();
  await settle();
  await page.locator('[data-c1-edit-cancel]').click();
  await settle();
  const afterCancel = await page.evaluate(() => ({
    edit: document.documentElement.dataset.c1DashboardEdit,
    aside: Boolean(document.querySelector('aside[data-c1-widget-lib]')),
    widgets: document.querySelectorAll('[data-c1-layout-id]').length,
  }));
  record('cancel-discards', !afterCancel.edit && !afterCancel.aside && afterCancel.widgets === reloaded.rects.length, JSON.stringify(afterCancel));

  await page.locator('#c1-chrome-customize [data-c1-customize-open]').click();
  await page.waitForSelector('aside[data-c1-widget-lib]', { timeout: 10_000 });
  await page.locator('[data-c1-edit-reset]').click();
  await settle();
  await checkPacking('reset-default-packed', (b) => b.rects.length === header.widgets);
  await page.locator('[data-c1-edit-done]').click();
  await settle();

  // Legacy v2 layout migrates without discarding preferences
  await page.evaluate((key) => {
    localStorage.setItem(
      key,
      JSON.stringify({
        version: 2,
        items: [
          { id: 'l-1', widgetKey: 'panel-timeline', col: 1, row: 1, colSpan: 6, rowSpan: 1 },
          { id: 'l-2', widgetKey: 'panel-calendar', col: 7, row: 1, colSpan: 6, rowSpan: 2 },
          { id: 'l-3', widgetKey: 'panel-hotspots', col: 1, row: 2, colSpan: 6, rowSpan: 1 },
        ],
      }),
    );
  }, layoutKey);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-c1-grid] [data-c1-layout-id]', { timeout: 60_000 });
  await page.waitForTimeout(1000);
  await checkPacking('legacy-v2-migrated', (b) => b.rects.length === 3 && b.rects.find((x) => x.key === 'panel-calendar')?.minH === 414);

  const perf = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    return { domContentLoadedMs: Math.round(nav?.domContentLoadedEventEnd || 0), domNodes: document.getElementsByTagName('*').length };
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
writeFileSync(join(OUT, 'PROBE-RESULT.json'), JSON.stringify({ capturedAt: new Date().toISOString(), url: URL, results, measurements }, null, 2));
for (const r of results) console.log(`${r.status} ${r.id} ${r.detail}`);
console.log(`local-concept1-widget-probe: ${fail ? 'FAIL' : 'PASS'} pass=${results.length - fail} fail=${fail}`);
process.exit(fail ? 1 : 0);
