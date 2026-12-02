#!/usr/bin/env node
/**
 * Targeted regression — Publications by Type doughnut, label normalisation, date coverage survey.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const labJs = join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts');

const charts = readFileSync(join(labJs, 'concept1-charts.js'), 'utf8');
const carousel = readFileSync(join(labJs, 'concept1-carousel-data.js'), 'utf8');
const analytics = readFileSync(join(labJs, 'concept1-publication-analytics.js'), 'utf8');

let fail = 0;
const checks = [];
const pass = (id, detail = '') => checks.push({ id, ok: true, detail });
const failMsg = (id, detail = '') => {
  fail += 1;
  checks.push({ id, ok: false, detail });
};

if (analytics.includes('buildPublicationTypeDoughnutSegments') && analytics.includes("label: 'Other'")) {
  pass('type-doughnut-other-slice');
} else failMsg('type-doughnut-other-slice');

if (analytics.includes('publicationTypeDisplayLabel') && analytics.includes('GOV.UK publication')) {
  pass('type-label-normalisation');
} else failMsg('type-label-normalisation');

if (analytics.includes('analysePublicationPublishedDates')) pass('published-date-survey');
else failMsg('published-date-survey');

if (charts.includes('ariaLabel') && charts.includes('percentDenominator')) pass('doughnut-a11y-and-pct-base');
else failMsg('doughnut-a11y-and-pct-base');

if (!charts.includes('aria-label="Obligation status doughnut"')) pass('no-hardcoded-obligation-aria-on-shared-chart');
else failMsg('no-hardcoded-obligation-aria-on-shared-chart');

if (carousel.includes("ariaLabel: 'Publications by type'") && carousel.includes('buildPublicationTypeDoughnutSegments')) {
  pass('pub-by-type-wired');
} else failMsg('pub-by-type-wired');

if (carousel.includes('percentDenominator: typePack.catalogueTotal')) pass('type-percent-of-full-catalogue');
else failMsg('type-percent-of-full-catalogue');

// Deterministic segment maths (no backend)
const fixture = [
  { publicationType: 'Policy Statement' },
  { publicationType: 'Policy Statement' },
  { publicationType: 'govuk_publication' },
  { publicationType: 'Publication' },
  { publicationType: 'Guidance' },
  { publicationType: 'Guidance' },
  { publicationType: 'Speech' },
];
// Inline replicate of builder logic for regression (import would need bundler)
const analyticsUrl = pathToFileURL(join(labJs, 'concept1-publication-analytics.js')).href;
const { buildPublicationTypeDoughnutSegments, analysePublicationPublishedDates, publicationTypeDisplayLabel } =
  await import(analyticsUrl);

const pack = buildPublicationTypeDoughnutSegments(fixture, { topN: 3 });
const sum = pack.segments.reduce((s, x) => s + x.value, 0);
if (pack.reconciled && sum === fixture.length && pack.segments.some((s) => s.label === 'Other')) {
  pass('fixture-reconcile', `sum=${sum}`);
} else failMsg('fixture-reconcile', `reconciled=${pack.reconciled} sum=${sum}`);

const pctSum = pack.segments.reduce((s, seg) => s + Math.round((seg.value / pack.catalogueTotal) * 100), 0);
const pctDrift = Math.abs(pctSum - 100);
if (pctDrift <= Math.max(2, pack.segments.length)) pass('fixture-percent-rounding', `pctSum=${pctSum}`);
else failMsg('fixture-percent-rounding', `pctSum=${pctSum} drift=${pctDrift}`);

const largeFixture = Array.from({ length: 100 }, (_, i) => ({
  publicationType: i < 40 ? 'Policy statement' : i < 70 ? 'Guidance' : i < 85 ? 'govuk_publication' : 'Publication',
}));
const largePack = buildPublicationTypeDoughnutSegments(largeFixture, { topN: 5 });
const largeSum = largePack.segments.reduce((s, x) => s + x.value, 0);
const largePct = largePack.segments.reduce((s, seg) => s + Math.round((seg.value / largePack.catalogueTotal) * 100), 0);
if (largePack.reconciled && largeSum === 100 && Math.abs(largePct - 100) <= largePack.segments.length) {
  pass('large-catalogue-kpi-reconcile', `center=${largePack.catalogueTotal} pctSum=${largePct}`);
} else failMsg('large-catalogue-kpi-reconcile', JSON.stringify({ largeSum, largePct, reconciled: largePack.reconciled }));

if (publicationTypeDisplayLabel({ publicationType: 'govuk_publication' }) === 'GOV.UK publication') {
  pass('fixture-govuk-label');
} else failMsg('fixture-govuk-label');

const dates = analysePublicationPublishedDates([
  { id: 'a', publishedDate: '2026-01-01' },
  { id: 'b', display: { detectedAt: '2026-02-01' } },
]);
if (dates.withPublishedDate === 1 && dates.withoutPublishedDate === 1 && dates.withDetectedAt === 1) {
  pass('fixture-date-survey');
} else failMsg('fixture-date-survey', JSON.stringify(dates));

const outDir = join(repo, 'docs/uat/evidence/wdg-def-dashboard-2026-12-02');
mkdirSync(outDir, { recursive: true });
const payload = {
  generatedAt: new Date().toISOString(),
  fail,
  pass: checks.filter((c) => c.ok).length,
  checks,
  note: 'Missing publication_date counts are computed at runtime via analysePublicationPublishedDates on loaded catalogue rows.',
};
writeFileSync(join(outDir, 'PUBLICATION-TYPE-DOUGHNUT-REGRESSION.json'), JSON.stringify(payload, null, 2));
console.log(`concept1-publication-type-regression: ${fail ? 'FAIL' : 'PASS'} (${payload.pass} checks)`);
process.exit(fail ? 1 : 0);