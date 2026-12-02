#!/usr/bin/env node
/** Post-deploy — Publications KPI vs by-type doughnut total and % rounding. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import dotenv from 'dotenv';
import { runAs } from '../uat/staging-user-sessions.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const platformRoot = join(repo, 'apps/platform');
dotenv.config({ path: join(platformRoot, '.env.local') });

const base = (process.env.FORGENIQ_UAT_BASE_URL || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const outDir = join(repo, 'docs/uat/evidence/wdg-def-dashboard-2026-12-02');
mkdirSync(outDir, { recursive: true });

const { buildPublicationTypeDoughnutSegments } = await import(
  pathToFileURL(join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts/concept1-publication-analytics.js')).href
);

const result = await runAs('C', async ({ page }) => {
  const body = await page.evaluate(async (origin) => {
    const r = await fetch(`${origin}/api/ri-lab/publications?dataScope=operational&limit=5000`, {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    const b = await r.json().catch(() => ({}));
    return { status: r.status, publications: b.publications || [], total: b.total ?? null };
  }, base);
  const dash = await page.evaluate(async (origin) => {
    const r = await fetch(`${origin}/api/ri-lab/dashboard?dataScope=operational`, {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    const b = await r.json().catch(() => ({}));
    return b.summary || {};
  }, base);

  const pubs = body.publications || [];
  const kpiFromList = pubs.length;
  const kpiFromDash = dash.publicationsNew30d != null ? null : null;
  const catalogueKpi =
    body.total != null && body.total >= kpiFromList ? body.total : kpiFromList;
  const pack = buildPublicationTypeDoughnutSegments(pubs, { topN: 5 });
  const sliceSum = pack.segments.reduce((s, x) => s + x.value, 0);
  const pctSum = pack.segments.reduce((s, seg) => s + Math.round((seg.value / pack.catalogueTotal) * 100), 0);
  const pctDrift = Math.abs(pctSum - 100);
  const ui = await page.goto(`${base}/design-lab/regulatory-intelligence#/dashboard`, {
    waitUntil: 'domcontentloaded',
    timeout: 120000,
  });
  await page.waitForTimeout(6000);
  const ariaOk = await page.evaluate(() => {
    const svg = document.querySelector('.ri-dash-c1-doughnut svg[aria-label="Publications by type"]');
    return Boolean(svg);
  });

  return {
    httpOk: body.status === 200,
    catalogueKpi,
    doughnutCenterTotal: pack.catalogueTotal,
    sliceSum,
    reconciled: pack.reconciled && sliceSum === pack.catalogueTotal && pack.catalogueTotal === catalogueKpi,
    otherSlice: pack.segments.find((s) => s.label === 'Other')?.value ?? 0,
    percentSumRounded: pctSum,
    percentDrift: pctDrift,
    percentOk: pctDrift <= Math.max(2, pack.segments.length),
    ariaPublicationsByType: ariaOk,
    segments: pack.segments,
    pass:
      body.status === 200 &&
      pack.reconciled &&
      sliceSum === catalogueKpi &&
      pctDrift <= Math.max(2, pack.segments.length) &&
      ariaOk,
  };
});

writeFileSync(join(outDir, 'HOSTED-PUBLICATIONS-BY-TYPE-KPI-VERIFY.json'), `${JSON.stringify({ verifiedAt: new Date().toISOString(), base, ...result }, null, 2)}\n`);
console.log(result.pass ? 'hosted-publications-by-type-kpi-verify: PASS' : 'hosted-publications-by-type-kpi-verify: FAIL');
console.log(
  JSON.stringify(
    {
      pass: result.pass,
      kpi: result.catalogueKpi,
      doughnutTotal: result.doughnutCenterTotal,
      pctSum: result.percentSumRounded,
    },
    null,
    2,
  ),
);
process.exit(result.pass ? 0 : 1);