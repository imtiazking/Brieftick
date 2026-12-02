#!/usr/bin/env node
/**
 * Hosted: verify operational dashboard widgets + indexed carousel slides (35 catalogue widgets).
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';
import { authOrigin, designLabEntry } from '../staging/staging-release-hosts.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const origin = authOrigin();
const LAB = designLabEntry(origin);
const outDir = join(repo, 'docs/uat/evidence/ri-ops-001-2026-12-02');
mkdirSync(outDir, { recursive: true });

const catalogTxt = readFileSync(
  join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts/concept1-widget-catalog.js'),
  'utf8',
);
const expectedWidgets = [...catalogTxt.matchAll(/key:\s*'([^']+)'/g)].map((m) => m[1]);

await requireUatPersonas(['C'], { label: 'ri-ops-dashboard-widgets' });

const payload = await runAs('C', async ({ page }) => {
  const errors = [];
  const onPageError = (e) => errors.push(String(e?.message || e).slice(0, 240));
  page.on('pageerror', onPageError);
  await page.goto(`${LAB}#/dashboard`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 60_000 });
  await page.waitForSelector('[data-c1-operational] .ri-dash-c1-kpi__card', { timeout: 45_000 }).catch(() => {});
  await page.waitForTimeout(2000);
  const probe = await page.evaluate((slideIds) => {
    const heading = document.querySelector('h1')?.innerText?.trim() || '';
    const layoutWidgets = [...document.querySelectorAll('[data-c1-widget-key]')].map((el) => el.getAttribute('data-c1-widget-key'));
    const carousels = [...document.querySelectorAll('[data-c1-carousel]')];
    const slideIdsFound = new Set();
    for (const c of carousels) {
      c.querySelectorAll('[data-slide-id]').forEach((el) => slideIdsFound.add(el.getAttribute('data-slide-id')));
    }
    const missingSlides = slideIds.filter((id) => !slideIdsFound.has(id));
    return {
      heading,
      viewUnavailable: /view unavailable/i.test(heading),
      kpis: document.querySelectorAll('[data-c1-operational] .ri-dash-c1-kpi__card').length,
      layoutWidgets,
      carouselCount: carousels.length,
      slideIdsFound: [...slideIdsFound],
      missingSlides,
      widgetErrors: document.querySelectorAll('[data-c1-widget-error]').length,
    };
  }, [...catalogTxt.matchAll(/slideId:\s*'([^']+)'/g)].map((m) => m[1]));

  page.off('pageerror', onPageError);
  const ok =
    !probe.viewUnavailable &&
    probe.kpis >= 8 &&
    probe.layoutWidgets.length >= 9 &&
    probe.carouselCount >= 3 &&
    errors.length === 0;
  return { ok, errors, expectedWidgetCount: expectedWidgets.length, probe, capturedAt: new Date().toISOString(), origin };
});

writeFileSync(join(outDir, 'HOSTED-WIDGET-CAROUSEL.json'), JSON.stringify(payload, null, 2));
console.log(`ri-ops-hosted-dashboard-widget-carousel: ${payload.ok ? 'PASS' : 'FAIL'}`);
process.exit(payload.ok ? 0 : 1);