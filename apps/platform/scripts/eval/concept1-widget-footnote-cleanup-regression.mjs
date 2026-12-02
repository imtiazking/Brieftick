#!/usr/bin/env node
/**
 * Connected dashboard widgets: no yellow demo-tag footnotes, no org names in captions.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const lab = join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts');
const css = readFileSync(join(repo, 'design-lab/regulatory-intelligence/css/dashboard-concepts.css'), 'utf8');
const charts = readFileSync(join(lab, 'concept1-charts.js'), 'utf8');
const carousel = readFileSync(join(lab, 'concept1-carousel-data.js'), 'utf8');
const row4 = readFileSync(join(lab, 'concept1-row4-data.js'), 'utf8');
const business = readFileSync(join(lab, 'concept1-business-copy.js'), 'utf8');
const analytics = readFileSync(join(lab, 'concept1-publication-analytics.js'), 'utf8');

let fail = 0;
const checks = [];
const pass = (id, detail = '') => checks.push({ id, ok: true, detail });
const failMsg = (id, detail = '') => {
  fail += 1;
  checks.push({ id, ok: false, detail });
};

if (charts.includes('renderWidgetCaption')) pass('charts-use-caption-helper');
else failMsg('charts-use-caption-helper');

if (!css.includes('border-left: 2px solid var(--c1-amber)') || css.includes('.ri-dash-c1-caption--amber')) {
  pass('amber-only-on-caption-modifier');
} else failMsg('amber-only-on-caption-modifier', 'default tag still amber');

if (!charts.includes('accurate empty state')) pass('no-accurate-empty-state-tag');
else failMsg('no-accurate-empty-state-tag');

const combined = `${carousel}\n${row4}`;
if (!/Organisation:\s\$\{/.test(combined) && !combined.includes('organisationScopeFootnote(st)')) {
  pass('no-org-scope-in-widget-data');
} else failMsg('no-org-scope-in-widget-data');

if (!combined.includes('withOrganisationNote')) pass('no-withOrganisationNote-in-slides');
else failMsg('no-withOrganisationNote-in-slides');

if (!combined.includes('REGISTER_FOOTNOTES')) pass('no-register-footnote-constants-in-slides');
else failMsg('no-register-footnote-constants-in-slides');

if (business.match(/complianceDeadlineFootnote[\s\S]*tone:\s*'amber'/))
  failMsg('compliance-deadline-amber-caption');
else pass('compliance-deadline-no-amber-caption');

if (analytics.includes("tone: 'amber'")) failMsg('publication-footnote-amber');
else pass('publication-footnote-no-amber');

if (combined.includes('complianceDeadlineFootnote(')) failMsg('compliance-deadline-footnote-call');
else pass('no-compliance-deadline-footnote-call');

if (carousel.includes('renderWidgetCaption') || charts.includes('renderWidgetCaption')) pass('caption-pipeline');

const outDir = join(repo, 'docs/uat/evidence/wdg-def-dashboard-2026-12-02');
mkdirSync(outDir, { recursive: true });
const payload = { generatedAt: new Date().toISOString(), pass: fail === 0, fail, checks };
writeFileSync(join(outDir, 'WIDGET-FOOTNOTE-CLEANUP-REGRESSION.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(payload.pass ? 'concept1-widget-footnote-cleanup-regression: PASS' : 'concept1-widget-footnote-cleanup-regression: FAIL');
if (fail) console.log(JSON.stringify(checks.filter((c) => !c.ok), null, 2));
process.exit(fail ? 1 : 0);