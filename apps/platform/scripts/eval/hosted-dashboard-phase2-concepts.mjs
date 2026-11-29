#!/usr/bin/env node
/**
 * Hosted verification of Phase 2 dashboard concept previews on candidate staging (authenticated User A).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';
import { playwrightLaunchOptions } from './playwright-ci-launch.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const ORIGIN = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const LAB = `${ORIGIN}/design-lab/regulatory-intelligence/index.html`;
const DAY = new Date().toISOString().slice(0, 10);
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `dashboard-phase2-candidate-${DAY}`);
mkdirSync(OUT, { recursive: true });

const ROUTES = [
  ['comparison', '#/dashboard-concepts', '.ri-dash-compare'],
  ...[1, 2, 3, 4, 5].map((n) => [`c${n}`, `#/dashboard-concepts/${n}`, `[data-dash-concept="${n}"]`]),
];

const results = [];

await requireUatPersonas(['A'], { label: 'hosted-dashboard-phase2' });

await runAs('A', async ({ page }) => {
  for (const [label, hash, sel] of ROUTES) {
    await page.goto(`${LAB}${hash}`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
    await page.waitForSelector('#ri-sidebar .ri-sidebar__nav', { timeout: 60_000 });
    await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 45_000 });
    const notFound = await page.locator('text=No view is registered').isVisible().catch(() => false);
    const gate = await page.locator('text=Backend unavailable').isVisible().catch(() => false);
    let conceptVisible = false;
    try {
      await page.waitForSelector(`#ri-main ${sel}`, { timeout: 25_000 });
      conceptVisible = true;
    } catch {
      conceptVisible = false;
    }
    const railHidden = await page.evaluate(() => {
      const rail = document.getElementById('ri-calendar-rail');
      const reopen = document.getElementById('ri-calendar-rail-reopen');
      return Boolean(rail?.hidden) && Boolean(!reopen || reopen.hidden);
    });
    const pass = conceptVisible && !notFound && railHidden;
    results.push({ label, hash, pass, notFound, backendGate: gate, conceptVisible, railHidden });
    await page.screenshot({ path: join(OUT, `hosted-${label}.png`), fullPage: false });
    console.log(`${pass ? 'PASS' : 'FAIL'} ${label} @ ${ORIGIN}${hash}`);
  }
});

writeFileSync(
  join(OUT, 'RESULT.json'),
  JSON.stringify({ origin: ORIGIN, lab: LAB, at: new Date().toISOString(), results }, null, 2),
);
const failed = results.filter((r) => !r.pass);
if (failed.length) {
  console.error(`hosted-dashboard-phase2-concepts: FAIL ${failed.length}/${results.length}`);
  process.exit(1);
}
console.log(`hosted-dashboard-phase2-concepts: PASS ${results.length} @ ${OUT}`);