#!/usr/bin/env node
/**
 * Activate and render-check all 35 catalogue widgets on operational dashboard (User C).
 * Adds off-layout widgets, verifies render/unavailable state, removes added widgets to restore grid.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';
import { authOrigin, designLabEntry } from '../staging/staging-release-hosts.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const LAB = designLabEntry(authOrigin());
const OUT = join(repo, 'docs/uat/evidence/ri-ops-closeout-2026-12-02');
mkdirSync(OUT, { recursive: true });

const catalogTxt = readFileSync(
  join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts/concept1-widget-catalog.js'),
  'utf8',
);
const WIDGETS = [...catalogTxt.matchAll(/key:\s*'([^']+)'/g)].map((m) => ({ key: m[1] }));

async function openCustomize(page) {
  await page.goto(`${LAB}#/dashboard`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 45_000 });
  await page.waitForSelector('[data-c1-operational]', { timeout: 45_000 });
  await page.evaluate(() => document.querySelector('#c1-chrome-customize [data-c1-customize-open]')?.click());
  await page.waitForFunction(() => document.documentElement.dataset.c1DashboardEdit === '1', null, { timeout: 30_000 });
  await page.waitForSelector('aside[data-c1-widget-lib]', { timeout: 30_000 });
}

const results = await runAs('C', async ({ page }) => {
  const widgets = [];
  const errors = [];
  const onErr = (e) => errors.push(String(e?.message || e).slice(0, 160));
  page.on('pageerror', onErr);
  await openCustomize(page);

  for (const { key } of WIDGETS) {
    let status = 'LIVE_VERIFIED';
    let detail = '';
    const onGrid = await page.locator(`[data-c1-widget-key="${key}"]`).count();
    let added = false;
    if (!onGrid) {
      const addBtn = page.locator(`[data-c1-add-widget="${key}"]`);
      if ((await addBtn.count()) === 0) {
        status = 'CONFIRMED_DEFECT';
        detail = 'not in library';
      } else if (await addBtn.isDisabled()) {
        status = 'LIVE_VERIFIED';
        detail = 'present via panel carousel';
      } else {
        await addBtn.click({ timeout: 8_000 }).catch(() => {});
        added = true;
        await page.waitForSelector(`[data-c1-widget-key="${key}"]`, { timeout: 12_000 }).catch(() => {});
      }
    }
    const probe = await page.evaluate((widgetKey) => {
      const root = document.querySelector(`[data-c1-widget-key="${widgetKey}"]`);
      if (!root) return { found: false };
      const err = root.querySelector('[data-c1-widget-error]');
      const text = (root.textContent || '').trim();
      const honestUnavailable = /\bunavailable\b/i.test(text) && !err;
      const chart = root.querySelector('[data-c1-carousel], .ri-dash-c1-chart, svg, canvas, .ri-dash-c1-timeline, .ri-dash-c1-actions, .ri-dash-c1-cal, .ri-dash-c1-kpi');
      return {
        found: true,
        renderError: Boolean(err),
        honestUnavailable,
        hasContent: Boolean(chart),
        textLen: text.length,
      };
    }, key);

    if (probe.found) {
      if (probe.renderError) status = 'CONFIRMED_DEFECT';
      else if (probe.honestUnavailable) status = 'GENUINE_DATA_GAP';
      else if (probe.hasContent || probe.textLen > 12) status = 'LIVE_VERIFIED';
      else status = 'OUTSTANDING_VERIFICATION';
      detail = JSON.stringify(probe);
      if (added) {
        await page.locator(`[data-c1-layout-id] [data-c1-widget-key="${key}"]`).locator('..').locator('[data-c1-remove-widget]').click({ timeout: 5_000 }).catch(() => {});
        await page.waitForTimeout(300);
      }
    } else if (status !== 'CONFIRMED_DEFECT') {
      status = 'CONFIRMED_DEFECT';
      detail = 'widget not found after add';
    }
    widgets.push({ key, status, detail, onGrid: onGrid > 0, added });
  }

  page.off('pageerror', onErr);
  return { widgets, pageErrors: errors };
});

const summary = {
  capturedAt: new Date().toISOString(),
  origin: authOrigin(),
  baselineDeployment: 'dpl_HZwxiZGdK4RijVQjgUrc3247mxfo',
  note: 'Hosted run reflects deployed bundle; CUST-001/DS-002 timing fixes verified locally until next deploy',
  totals: {
    live: results.widgets.filter((w) => w.status === 'LIVE_VERIFIED').length,
    gap: results.widgets.filter((w) => w.status === 'GENUINE_DATA_GAP').length,
    defect: results.widgets.filter((w) => w.status === 'CONFIRMED_DEFECT').length,
    outstanding: results.widgets.filter((w) => w.status === 'OUTSTANDING_VERIFICATION').length,
  },
  ...results,
};
writeFileSync(join(OUT, 'WIDGET-ACTIVATION-35.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary.totals));
process.exit(summary.totals.defect ? 1 : 0);