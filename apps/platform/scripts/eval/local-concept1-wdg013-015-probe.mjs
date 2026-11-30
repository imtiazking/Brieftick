#!/usr/bin/env node
/**
 * Focused local probe for WDG-013 (sidebar height), WDG-014 (library icons), WDG-015 (library toggle).
 * Requires `npx serve -l 3100 --no-clipboard .` from the repo root.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const BASE = (process.env.C1_PROBE_BASE || 'http://localhost:3100').replace(/\/$/, '');
const URL = `${BASE}/design-lab/regulatory-intelligence/index.html#/dashboard-concepts/1`;
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `concept1-wdg013-015-${new Date().toISOString().slice(0, 10)}`);
mkdirSync(OUT, { recursive: true });

const results = [];
const record = (id, ok, detail = '') => results.push({ id, status: ok ? 'PASS' : 'FAIL', detail });

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e?.message || e)));

  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-c1-grid]', { timeout: 60_000 });
  await page.waitForTimeout(1200);

  const sidebarCheck = async (tag) => {
    const m = await page.evaluate(() => {
      const side = document.querySelector('.ri-sidebar');
      const scroll = document.querySelector('.ri-sidebar__scroll');
      const chrome = document.querySelector('.ri-shell-header');
      if (!side) return null;
      const sr = side.getBoundingClientRect();
      const cr = chrome?.getBoundingClientRect();
      const cs = getComputedStyle(side);
      return {
        top: Math.round(sr.top),
        bottom: Math.round(sr.bottom),
        height: Math.round(sr.height),
        chromeBottom: cr ? Math.round(cr.bottom) : null,
        viewport: window.innerHeight,
        gapBottom: window.innerHeight - Math.round(sr.bottom),
        borderRight: cs.borderRightColor,
        sticky: cs.position,
        scrollOverflow: scroll ? getComputedStyle(scroll).overflowY : null,
        scrollH: scroll ? Math.round(scroll.getBoundingClientRect().height) : null,
      };
    });
    const fillsViewport =
      m && m.height + 2 >= m.viewport - (m.chromeBottom || 0) && m.gapBottom <= 2;
    const underHeader =
      tag === 'scrolled'
        ? m && m.top <= (m.chromeBottom || 0) + 2 && m.top >= 0
        : m && Math.abs(m.top - (m.chromeBottom || 0)) <= 2;
    record(`sidebar-reaches-bottom-${tag}`, Boolean(fillsViewport && underHeader), JSON.stringify(m));
    return m;
  };

  await sidebarCheck('default');
  await page.screenshot({ path: join(OUT, '01-sidebar-default.png'), fullPage: false });

  await page.evaluate(() => window.scrollTo(0, 800));
  await page.waitForTimeout(400);
  await sidebarCheck('scrolled');
  await page.screenshot({ path: join(OUT, '02-sidebar-scrolled.png'), fullPage: false });
  await page.evaluate(() => window.scrollTo(0, 0));

  const leftToggle = await page.evaluate(() => {
    const btn = document.querySelector('.ri-sidebar__rail-toggle:not([data-c1-lib-toggle])');
    if (!btn) return null;
    const r = btn.getBoundingClientRect();
    const cs = getComputedStyle(btn);
    return {
      w: Math.round(r.width),
      h: Math.round(r.height),
      radius: cs.borderRadius,
      bg: cs.backgroundColor,
      border: cs.borderColor,
      color: cs.color,
    };
  });

  await page.locator('#c1-chrome-customize [data-c1-customize-open]').click();
  await page.waitForSelector('aside[data-c1-widget-lib]', { timeout: 10_000 });
  await page.waitForTimeout(400);

  const expandedToggle = await page.evaluate(() => {
    const btn = document.querySelector('[data-c1-lib-toggle]');
    const icons = btn?.querySelector('svg')?.outerHTML || '';
    const r = btn.getBoundingClientRect();
    const cs = getComputedStyle(btn);
    return {
      w: Math.round(r.width),
      h: Math.round(r.height),
      radius: cs.borderRadius,
      bg: cs.backgroundColor,
      border: cs.borderColor,
      color: cs.color,
      left: Math.round(r.left),
      libLeft: Math.round(document.querySelector('aside[data-c1-widget-lib]')?.getBoundingClientRect().left || 0),
      chevronRight: icons.includes('m6 17 5-5') || icons.includes('m6 17 5-5-5-5'),
      hasClass: btn?.classList.contains('ri-sidebar__rail-toggle'),
    };
  });
  record(
    'toggle-matches-left-expanded',
    leftToggle &&
      expandedToggle &&
      expandedToggle.hasClass &&
      expandedToggle.w === leftToggle.w &&
      expandedToggle.h === leftToggle.h &&
      expandedToggle.radius === leftToggle.radius &&
      expandedToggle.chevronRight &&
      Math.abs(expandedToggle.libLeft - expandedToggle.left - expandedToggle.w / 2) <= 20,
    JSON.stringify({ leftToggle, expandedToggle }),
  );
  await page.screenshot({ path: join(OUT, '03-library-expanded.png'), fullPage: false });

  await page.locator('[data-c1-lib-toggle]').click();
  await page.waitForTimeout(400);

  const collapsed = await page.evaluate(() => {
    const lib = document.querySelector('aside[data-c1-widget-lib]');
    const btn = document.querySelector('[data-c1-lib-toggle]');
    const icons = [...lib.querySelectorAll('.ri-dash-c1-lib__widget-icon')];
    const paths = icons.map((el) => el.querySelector('svg')?.innerHTML || '');
    const unique = new Set(paths);
    const sizes = icons.slice(0, 8).map((el) => {
      const svg = el.querySelector('svg');
      const r = el.getBoundingClientRect();
      const libR = lib.getBoundingClientRect();
      return {
        svgW: svg ? Math.round(svg.getBoundingClientRect().width) : 0,
        svgH: svg ? Math.round(svg.getBoundingClientRect().height) : 0,
        centerOffset: Math.round(r.left + r.width / 2 - (libR.left + libR.width / 2)),
      };
    });
    const stroke = icons[0]?.querySelector('svg')?.getAttribute('stroke-width');
    const chevron = btn?.querySelector('svg')?.outerHTML || '';
    return {
      collapsed: lib.classList.contains('ri-dash-c1-widget-lib--collapsed'),
      iconCount: icons.length,
      uniqueIcons: unique.size,
      sizes,
      stroke,
      chevronLeft: chevron.includes('m11 17-5-5') || chevron.includes('m11 17-5-5 5-5'),
      tipAttr: icons.filter((el) => el.hasAttribute('data-c1-lib-tip')).length,
    };
  });
  record(
    'collapsed-icons-distinct',
    collapsed.collapsed && collapsed.uniqueIcons >= Math.min(12, collapsed.iconCount - 2) && collapsed.sizes.every((s) => s.svgW === 18 && s.svgH === 18 && Math.abs(s.centerOffset) <= 2),
    JSON.stringify(collapsed),
  );
  record('collapsed-chevron-points-left', collapsed.chevronLeft, `stroke=${collapsed.stroke}`);

  const tipIcon = page.locator('.ri-dash-c1-widget-lib--collapsed [data-c1-lib-tip]').first();
  await tipIcon.focus();
  await page.waitForTimeout(200);
  const tip = await page.evaluate(() => {
    const tipEl = document.getElementById('c1-widget-lib-tip');
    const icon = document.querySelector('.ri-dash-c1-widget-lib--collapsed [data-c1-lib-tip]');
    const r = tipEl?.getBoundingClientRect();
    const ir = icon?.getBoundingClientRect();
    return {
      visible: Boolean(tipEl && !tipEl.hidden && tipEl.textContent?.length > 0 && r && r.width > 0),
      text: tipEl?.textContent || '',
      clipped: r ? r.right > window.innerWidth + 1 || r.left < -1 || r.top < -1 : true,
      leftOfIcon: Boolean(r && ir && r.right <= ir.left + 1),
    };
  });
  record('collapsed-tooltip', tip.visible && !tip.clipped && tip.leftOfIcon, JSON.stringify(tip));
  await page.screenshot({ path: join(OUT, '04-library-collapsed-tooltip.png'), fullPage: false });

  const addable = page.locator('.ri-dash-c1-widget-lib--collapsed [data-c1-lib-drag][draggable="true"]').first();
  const before = await page.locator('[data-c1-layout-id]').count();
  await addable.focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  const after = await page.locator('[data-c1-layout-id]').count();
  record('add-from-collapsed-icon', after === before + 1, `${before} -> ${after}`);

  const masonry = await page.evaluate(() => {
    const grid = document.querySelector('[data-c1-grid]');
    const items = [...document.querySelectorAll('[data-c1-layout-id]')].map((el) => el.getBoundingClientRect());
    let overlaps = 0;
    for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        const a = items[i];
        const b = items[j];
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) overlaps += 1;
      }
    }
    return { masonry: grid?.classList.contains('ri-dash-c1-grid--masonry'), overlaps, count: items.length };
  });
  record('masonry-unaffected', masonry.masonry && masonry.overlaps === 0, JSON.stringify(masonry));

  const idle = await page.evaluate(
    () =>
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
        }, 2500);
      }),
  );
  record('idle-stable', idle.childList < 20 && idle.styleWrites === 0, JSON.stringify(idle));
  record('no-page-errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} catch (err) {
  record('probe-abort', false, err?.message || String(err));
} finally {
  await browser.close();
}

const fail = results.filter((r) => r.status === 'FAIL').length;
writeFileSync(join(OUT, 'PROBE-RESULT.json'), JSON.stringify({ capturedAt: new Date().toISOString(), url: URL, results }, null, 2));
for (const r of results) console.log(`${r.status} ${r.id} ${r.detail}`);
console.log(`local-concept1-wdg013-015-probe: ${fail ? 'FAIL' : 'PASS'} pass=${results.length - fail} fail=${fail}`);
process.exit(fail ? 1 : 0);
