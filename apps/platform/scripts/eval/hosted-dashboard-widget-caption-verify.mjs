#!/usr/bin/env node
/** Hosted — operational dashboard widgets must not show amber caption strips. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { runAs } from '../uat/staging-user-sessions.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const platformRoot = join(repo, 'apps/platform');
dotenv.config({ path: join(platformRoot, '.env.local') });

const base = (process.env.FORGENIQ_UAT_BASE_URL || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const outDir = join(repo, 'docs/uat/evidence/wdg-def-dashboard-2026-12-02');
mkdirSync(outDir, { recursive: true });

const FORBIDDEN_SNIPPETS = [
  'remediation action(s) due within 7 days are included',
  'omitted from monthly bars',
  'have no published date',
  'Organisation:',
];

const result = await runAs('C', async ({ page }) => {
  await page.goto(`${base}/design-lab/regulatory-intelligence#/dashboard`, {
    waitUntil: 'domcontentloaded',
    timeout: 120000,
  });
  await page.waitForTimeout(8000);
  const scan = await page.evaluate((snippets) => {
    const amber = document.querySelectorAll('.ri-dash-c1-caption--amber');
    const captions = [...document.querySelectorAll('.ri-dash-c1-captions, .ri-dash-c1-caption')].map((el) =>
      (el.textContent || '').trim(),
    );
    const hits = snippets.filter((s) => captions.some((t) => t.includes(s)));
    return {
      amberCaptionCount: amber.length,
      captionTexts: captions.filter(Boolean).slice(0, 20),
      forbiddenSnippetHits: hits,
    };
  }, FORBIDDEN_SNIPPETS);

  const pass =
    scan.amberCaptionCount === 0 &&
    scan.forbiddenSnippetHits.length === 0 &&
  scan.captionTexts.every((t) => !/remediation action\(s\) due within 7 days are included/i.test(t));

  return { ...scan, pass };
});

const payload = { verifiedAt: new Date().toISOString(), base, ...result };
writeFileSync(join(outDir, 'HOSTED-DASHBOARD-CAPTION-VERIFY.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(payload.pass ? 'hosted-dashboard-widget-caption-verify: PASS' : 'hosted-dashboard-widget-caption-verify: FAIL');
console.log(JSON.stringify({ pass: payload.pass, amber: payload.amberCaptionCount, forbidden: payload.forbiddenSnippetHits }, null, 2));
process.exit(payload.pass ? 0 : 1);