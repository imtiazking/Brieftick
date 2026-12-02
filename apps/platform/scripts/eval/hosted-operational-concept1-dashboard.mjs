#!/usr/bin/env node
/**
 * Hosted candidate check: operational #/dashboard serves approved Concept 1.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const outDir = join(repo, 'docs/uat/evidence/operational-concept1-dashboard-2026-12-01');
mkdirSync(outDir, { recursive: true });

const LAB =
  process.env.FORGENIQ_LAB_ORIGIN ||
  'https://candidate-staging.forgeniq.com/design-lab/regulatory-intelligence/index.html';
const url = `${LAB}#/dashboard`;

await requireUatPersonas(['B'], { label: 'operational-concept1' });

const result = await runAs('B', async ({ page }) => {
  const payload = {
    capturedAt: new Date().toISOString(),
    url,
    ok: false,
    checks: {},
  };
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, {
    timeout: 60_000,
  });
  await page.waitForTimeout(3000);

  payload.checks = await page.evaluate(() => {
    const concept = document.querySelector('[data-dash-concept="1"]');
    const operational = concept?.getAttribute('data-c1-operational') === '1';
    const exploreBanner = Boolean(document.querySelector('.ri-dash-explore-banner'));
    const kpis = document.querySelectorAll('[data-c1-kpi]').length;
    const demoTags = [...document.querySelectorAll('.ri-dash-c1-demo-tag')].map((el) =>
      (el.textContent || '').trim(),
    );
    const demoScenario = demoTags.some((t) => /demonstration scenario/i.test(t));
    const headline = document.querySelector('.ri-dash-c1__headline')?.textContent?.trim() || '';
    const freshness = document.querySelector('.ri-dash-c1__freshness')?.textContent?.trim() || '';
    const railEl = document.getElementById('ri-calendar-rail');
    const railHidden = !railEl || railEl.hidden;
    return {
      hasConcept1: Boolean(concept),
      operational,
      exploreBanner,
      kpis,
      demoScenario,
      headline,
      freshness,
      railHidden,
      customizePresent: Boolean(document.querySelector('[data-c1-customize-root]')),
    };
  });

  await page.screenshot({ path: join(outDir, 'operational-dashboard.png'), fullPage: true });

  payload.ok =
    payload.checks.hasConcept1 &&
    payload.checks.operational &&
    !payload.checks.exploreBanner &&
    payload.checks.kpis === 8 &&
    !payload.checks.demoScenario &&
    payload.checks.railHidden &&
    payload.checks.customizePresent;

  return payload;
});

writeFileSync(join(outDir, 'RESULT.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);
