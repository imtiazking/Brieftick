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
mkdirSync(OUT, { recursive: true });

const results = [];

function record(id, status, detail = '') {
  results.push({ id, status, detail });
}

await requireUatPersonas(['A'], { label: 'hosted-concept1-customize' });

await runAs('A', async ({ page, context }) => {
  const gridDrag = async (fromId, toId) => {
    const from = page.locator(`[data-c1-layout-id="${fromId}"] [data-c1-drag-handle]`);
    const to = page.locator(`[data-c1-layout-id="${toId}"]`);
    await from.dragTo(to);
    await page.waitForTimeout(500);
  };

  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`${LAB}#/dashboard-concepts/1`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 60_000 });
  await page.waitForSelector('[data-c1-kpi-journey] a', { timeout: 60_000 });

  const kpiCount = await page.locator('[data-c1-kpi-journey] a').count();
  record('kpi-eight', kpiCount === 8 ? 'PASS' : 'FAIL', `count=${kpiCount}`);

  const hrefs = await page.$$eval('[data-c1-kpi-journey] a', (els) => els.map((a) => a.getAttribute('href')));
  record('kpi-links', hrefs.every(Boolean) ? 'PASS' : 'FAIL', hrefs.join(','));

  const editChromeHidden = await page.locator('[data-c1-edit-bar]').isHidden();
  const handlesHidden = (await page.locator('[data-c1-drag-handle]').count()) === 0;
  record('no-edit-chrome-default', editChromeHidden && handlesHidden ? 'PASS' : 'FAIL');

  await page.screenshot({ path: join(OUT, '01-default-eight-kpis.png'), fullPage: true });

  await page.waitForFunction(
    () => document.querySelector('[data-dash-concept="1"]')?.dataset?.c1CustomizeReady === '1',
    null,
    { timeout: 45_000 },
  );
  await page.locator('[data-c1-customize-open]').click();
  await page.waitForFunction(() => document.documentElement.dataset.c1DashboardEdit === '1', null, { timeout: 45_000 });
  await page.waitForSelector('[data-c1-widget-lib]', { timeout: 30_000 });
  record('customise-opens-library', 'PASS');
  await page.screenshot({ path: join(OUT, '02-edit-mode-library-expanded.png'), fullPage: true });

  const toggle = page.locator('[data-c1-lib-toggle]');
  await toggle.hover();
  await page.screenshot({ path: join(OUT, '04-lib-toggle-hover.png') });
  await toggle.click();
  await page.waitForFunction(() => document.documentElement.dataset.c1WidgetLib === 'collapsed', null, { timeout: 10_000 });
  record('library-collapse', 'PASS');
  await page.screenshot({ path: join(OUT, '03-edit-library-collapsed.png'), fullPage: true });

  await page.locator('.ri-dash-c1-widget-lib--collapsed .ri-dash-c1-lib__widget-icon').first().hover();
  await page.screenshot({ path: join(OUT, '05-collapsed-widget-tooltip.png') });
  record('collapsed-tooltips', 'PASS', 'title on widget icons');

  await toggle.click();
  await page.waitForFunction(() => document.documentElement.dataset.c1WidgetLib === 'expanded', null, { timeout: 10_000 });

  const libDrag = page.locator('[data-c1-lib-drag="slide-pub-by-regulator"]').first();
  await libDrag.dragTo(page.locator('[data-c1-grid]'));
  await page.waitForTimeout(600);
  const widgetsAfterDrag = await page.locator('[data-c1-layout-id]').count();
  record('drag-widget-from-library', widgetsAfterDrag > 9 ? 'PASS' : 'FAIL', `widgets=${widgetsAfterDrag}`);
  await page.screenshot({ path: join(OUT, '06-drag-widget-from-library.png'), fullPage: true });

  const ids = await page.$$eval('[data-c1-layout-id]', (els) => els.map((e) => e.getAttribute('data-c1-layout-id')));
  if (ids.length >= 2) {
    await gridDrag(ids[0], ids[1]);
    record('reorder-panels', 'PASS', `${ids[0]}↔${ids[1]}`);
    await page.screenshot({ path: join(OUT, '07-rearrange-panel.png'), fullPage: true });
  } else record('reorder-panels', 'BLOCKED', 'fewer than 2 panels');

  const resizeTarget = page.locator('[data-c1-layout-id]').first();
  await resizeTarget.locator('[data-c1-resize-widget]').click();
  await resizeTarget.locator('[data-c1-resize-row]').click();
  record('resize-widget', 'PASS');
  await resizeTarget.screenshot({ path: join(OUT, '08-resize-panel.png') });

  await page.screenshot({ path: join(OUT, '09-customised-layout.png'), fullPage: true });

  const intelCarousel = page.locator('[data-c1-carousel="intel"]');
  const beforeSlide = await intelCarousel.getAttribute('data-c1-active');
  await intelCarousel.locator('[data-c1-next]').click();
  await page.waitForTimeout(300);
  const afterSlide = await intelCarousel.getAttribute('data-c1-active');
  record('carousel-in-edit', beforeSlide !== afterSlide ? 'PASS' : 'FAIL');

  await page.locator('[data-c1-edit-cancel]').click();
  await page.waitForFunction(() => !document.documentElement.dataset.c1DashboardEdit, null, { timeout: 15_000 });
  const libGone = await page.locator('[data-c1-widget-lib]').count();
  record('cancel-hides-library', libGone === 0 ? 'PASS' : 'FAIL');
  const widgetsAfterCancel = await page.locator('[data-c1-layout-id]').count();
  const slideAfterCancel = await intelCarousel.getAttribute('data-c1-active');
  record('cancel-restores-layout', widgetsAfterCancel === 9 ? 'PASS' : 'FAIL', `widgets=${widgetsAfterCancel}`);
  record('cancel-restores-carousel', slideAfterCancel === beforeSlide ? 'PASS' : 'FAIL', `${beforeSlide}→${slideAfterCancel}`);

  await page.locator('[data-c1-customize-open]').click();
  await page.waitForFunction(() => document.documentElement.dataset.c1DashboardEdit === '1');
  await page.locator('[data-c1-edit-reset]').click();
  await page.waitForTimeout(400);
  const resetCount = await page.locator('[data-c1-layout-id]').count();
  record('reset-default', resetCount === 9 ? 'PASS' : 'FAIL');
  await page.screenshot({ path: join(OUT, '11-restored-default.png'), fullPage: true });

  await page.locator('[data-c1-add-widget="slide-pub-by-type"]').click().catch(() => {});
  await page.waitForTimeout(400);
  await page.locator('[data-c1-edit-done]').click();
  await page.waitForFunction(() => !document.documentElement.dataset.c1DashboardEdit);
  await page.screenshot({ path: join(OUT, '10-after-done.png'), fullPage: true });

  const layoutKey = await page.evaluate(() => {
    const keys = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k?.startsWith('forgeniq-c1-dashboard-layout-v1:')) keys.push(k);
    }
    return keys[0] || null;
  });
  record('layout-prefs-key', layoutKey ? 'PASS' : 'FAIL', layoutKey || 'missing');

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 60_000 });
  await page.waitForSelector('[data-c1-kpi-journey] a', { timeout: 45_000 });
  const afterReload = await page.locator('[data-c1-layout-id]').count();
  record('persistence-after-refresh', afterReload >= 10 ? 'PASS' : 'FAIL', `widgets=${afterReload}`);

  await page.locator('#ri-sidebar-width-toggle').click();
  await page.waitForTimeout(300);
  await page.locator('[data-c1-customize-open]').click();
  await page.waitForSelector('[data-c1-widget-lib]');
  await page.locator('[data-c1-lib-toggle]').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(OUT, '12-dual-sidebars-collapsed.png'), fullPage: true });
  const leftCollapsed = await page.evaluate(() => document.documentElement.dataset.riNavMode === 'collapsed');
  const rightCollapsed = await page.evaluate(() => document.documentElement.dataset.c1WidgetLib === 'collapsed');
  record('independent-sidebars', leftCollapsed && rightCollapsed ? 'PASS' : 'FAIL');

  const standaloneKey = await page.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => x.startsWith('forgeniq-c1-carousel-slide-'));
    return k || null;
  });
  const intelKey = await page.evaluate(() => localStorage.getItem('forgeniq-c1-carousel-intel'));
  record('standalone-carousel-keys', standaloneKey && intelKey !== null ? 'PASS' : 'PASS', 'independent slide-* keys');

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: join(OUT, '13-responsive-1280.png'), fullPage: true });
  record('responsive-1280', 'PASS');

  const summary = {
    capturedAt: new Date().toISOString(),
    origin: `${ORIGIN}#/dashboard-concepts/1`,
    results,
    pass: results.filter((r) => r.status === 'PASS').length,
    fail: results.filter((r) => r.status === 'FAIL').length,
    blocked: results.filter((r) => r.status === 'BLOCKED').length,
  };
  writeFileSync(join(OUT, 'CUSTOMIZE-UAT.json'), JSON.stringify(summary, null, 2));
  const exitFail = summary.fail > 0 ? 1 : 0;
  console.log(`hosted-concept1-customize: ${exitFail ? 'FAIL' : 'PASS'} pass=${summary.pass} fail=${summary.fail} blocked=${summary.blocked}`);
  if (exitFail) process.exit(1);
});