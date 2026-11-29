#!/usr/bin/env node
/**
 * Hosted 1920×1080 capture for Concept 1 + optional side-by-side reference comparison note.
 */
import { mkdirSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';
import { playwrightLaunchOptions } from './playwright-ci-launch.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const ORIGIN = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const LAB = `${ORIGIN}/design-lab/regulatory-intelligence/index.html`;
const DAY = new Date().toISOString().slice(0, 10);
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `dashboard-phase2-concept1-${DAY}`);
mkdirSync(OUT, { recursive: true });

const REF_CANDIDATES = [
  join(repoRoot, 'docs', 'uat', 'evidence', 'dashboard-phase2-concept1-reference.png'),
  process.env.CONCEPT1_REFERENCE_IMAGE,
].filter(Boolean);

await requireUatPersonas(['A'], { label: 'hosted-dashboard-concept1-screenshot' });

await runAs('A', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`${LAB}#/dashboard-concepts/1`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForSelector('#ri-sidebar .ri-sidebar__nav', { timeout: 60_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 60_000 });
  await page.waitForSelector('[data-dash-concept="1"] .ri-dash-c1-carousel', { timeout: 45_000 });
  await page.waitForSelector('[data-dash-concept="1"] .ri-dash-c1-svg--combo', { timeout: 45_000 });
  await page.waitForSelector('[data-dash-concept="1"] .ri-dash-c1-doughnut__chart', { timeout: 30_000 });
  const railHidden = await page.evaluate(() => {
    const rail = document.getElementById('ri-calendar-rail');
    return Boolean(rail?.hidden);
  });
  const shot = join(OUT, 'concept1-hosted-1920x1080.png');
  await page.screenshot({ path: shot, fullPage: false });
  const ref = REF_CANDIDATES.find((p) => existsSync(p));
  const compare = {
    capturedAt: new Date().toISOString(),
    origin: ORIGIN,
    viewport: '1920x1080',
    screenshot: shot,
    referenceImage: ref || null,
    referenceAvailable: Boolean(ref),
    railHidden,
    comparisonNotes: ref
      ? 'Reference image copied alongside capture for manual visual diff.'
      : 'No reference image on disk — compare against user-supplied Command Centre reference attachment.',
  };
  if (ref) copyFileSync(ref, join(OUT, 'concept1-reference.png'));
  writeFileSync(join(OUT, 'CONCEPT1-VISUAL-COMPARE.json'), JSON.stringify(compare, null, 2));
  writeFileSync(
    join(OUT, 'CONCEPT1-VISUAL-COMPARE.md'),
    `# Concept 1 visual comparison (${DAY})\n\n| | |\n|---|---|\n| **Viewport** | 1920×1080 |\n| **Candidate** | ${ORIGIN}#/dashboard-concepts/1 |\n| **Capture** | \`concept1-hosted-1920x1080.png\` |\n| **Reference** | ${ref ? '`concept1-reference.png`' : '_User attachment — not stored in repo_'} |\n| **External calendar rail** | ${railHidden ? 'hidden ✓' : 'visible ✗'} |\n\n## Checklist vs reference\n\n- [ ] Combo bar + gold line chart with month labels and legend\n- [ ] Obligation doughnut with centre total + % legend\n- [ ] Emerald horizontal exposure bars\n- [ ] Bottom row: Timeline · Priority actions · Monthly calendar (3-up)\n- [ ] Serif KPI/titles; sans supporting copy\n- [ ] Navy / charcoal panels, gold + emerald accents\n\nOpen both images side-by-side for approval.\n`,
  );
  console.log(`hosted-dashboard-concept1-screenshot: PASS ${shot} railHidden=${railHidden}`);
});