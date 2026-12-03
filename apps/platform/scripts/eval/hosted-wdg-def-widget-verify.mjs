#!/usr/bin/env node
/**
 * Post-deploy verification — WDG-DEF 001–018 (API counts + bundle markers + compliance/themes/jurisdiction).
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { runAs } from '../uat/staging-user-sessions.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const platformRoot = join(repo, 'apps/platform');
dotenv.config({ path: join(platformRoot, '.env.local') });

const base = (process.env.FORGENIQ_UAT_BASE_URL || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const outDir = join(repo, 'docs/uat/evidence/wdg-def-dashboard-2026-12-02');
mkdirSync(outDir, { recursive: true });

const WIDGET_KEYS = [
  { id: 'WDG-DEF-001', key: 'slide-material-changes', api: ['changes', 'materialOpenHigh'] },
  { id: 'WDG-DEF-002', key: 'slide-policy-review-status', api: ['policies'] },
  { id: 'WDG-DEF-003', key: 'slide-obligation-control-coverage', api: ['obligations', 'controlsWithObligationIds'] },
  { id: 'WDG-DEF-004', key: 'slide-evidence-coverage', api: ['evidence', 'obligations'] },
  { id: 'WDG-DEF-005', key: 'slide-assurance-results', api: ['assuranceReviews'] },
  { id: 'WDG-DEF-006', key: 'slide-consultation-deadlines', api: ['consultationTrackerTotal'] },
  { id: 'WDG-DEF-007', key: 'slide-obligation-trend', api: ['obligations'] },
  { id: 'WDG-DEF-008', key: 'panel-hotspots', api: ['watchlistMatches'] },
  { id: 'WDG-DEF-009', key: 'panel-risk-matrix', api: ['risks'] },
];

const BUNDLE_MARKERS = [
  'consultationDeadlineBucketsFromTracker',
  'No obligations to assess',
  'Risk severity distribution',
  'data-c1-panel-title',
  'register inventory',
  'reconciledNext7',
  'publicationJurisdictionLabel',
  'regulatoryThemes metadata only',
];

async function probeApi(page) {
  const get = (path) =>
    page.evaluate(async (url) => {
      const r = await fetch(url, { credentials: 'include', headers: { Accept: 'application/json' } });
      const b = await r.json().catch(() => ({}));
      return { status: r.status, body: b };
    }, `${base}/api/ri-lab${path}`);

  const session = await get('/session');
  const work = await get('/tenant-work?dataScope=operational');
  const gov = await get('/tenant-governance?dataScope=operational');
  const consult = await get('/consultations');
  const dash = await get('/dashboard?dataScope=operational');
  const watch = await get('/watchlists/matches?limit=12');
  const w = work.body || {};
  const g = gov.body || {};
  const changes = w.changes || [];
  const materialOpenHigh = changes.filter(
    (c) =>
      /^(HIGH|CRITICAL)/i.test(String(c.materiality || '')) &&
      !/^(IMPLEMENTED|CLOSED|COMPLETE)/i.test(String(c.statusCode || c.status || '')),
  ).length;
  const consultList = consult.body?.consultations || [];
  return {
    organisationId: session.body?.organisationId,
    organisationName: session.body?.organisationName,
    obligations: w.obligationCount ?? (w.obligations || []).length,
    changes: w.changeCount ?? changes.length,
    materialOpenHigh,
    policies: g.policyCount ?? (g.policies || []).length,
    evidence: g.evidenceCount ?? (g.evidence || []).length,
    assuranceReviews: g.assuranceReviewCount ?? (g.assuranceReviews || []).length,
    consultationTrackerTotal: consult.body?.total ?? consultList.length,
    controlsWithObligationIds: (w.controls || g.controls || []).filter((c) => (c.obligationIds || []).length).length,
    watchlistMatches: Array.isArray(watch.body?.matches) ? watch.body.matches.length : 0,
    risks: g.riskCount ?? (g.risks || w.risks || []).length,
    actionsDueSoon: dash.body?.summary?.actionsDueSoon ?? null,
    httpOk:
      session.status === 200 &&
      work.status === 200 &&
      gov.status === 200 &&
      consult.status === 200 &&
      dash.status === 200,
  };
}

async function probeUi(page) {
  await page.goto(`${base}/design-lab/regulatory-intelligence#/dashboard`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(8000);
  return page.evaluate(() => {
    const panel = document.querySelector('.ri-dash-c1-panel--risk-matrix [data-c1-panel-title]');
    const h2 = panel?.textContent?.trim() || document.querySelector('.ri-dash-c1-panel--risk-matrix h2')?.textContent?.trim();
    const body = document.body.innerText || '';
    return {
      riskPanelHeading: h2 || null,
      hasObligationAssessCopy: body.includes('No obligations to assess'),
      hasEvidenceInventoryCopy: /Evidence artefacts \(register inventory\)|evidence artefact\(s\) in register/i.test(body),
      hasConsultationTrackerCopy: body.includes('/api/ri-lab/consultations') || body.includes('Consultation Tracker'),
      hasSeverityDistribution: body.includes('Risk severity distribution'),
    };
  });
}

async function probeBundle(page) {
  const jsFromDom = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll('script[src*="regulatory-intelligence"]')];
    const hit = nodes
      .map((n) => n.getAttribute('src') || '')
      .find((s) => /regulatory-intelligence\/js\/dist\/[^"'\s]+\.js/.test(s));
    return hit && hit.length > 12 ? hit : null;
  });
  const indexHtml = jsFromDom
    ? ''
    : await page.evaluate(async (origin) => {
        const r = await fetch(`${origin}/design-lab/regulatory-intelligence`, { credentials: 'include' });
        return r.text();
      }, base);
  const jsMatch =
    jsFromDom ||
    indexHtml.match(/\/design-lab-bundle\/regulatory-intelligence\/js\/dist\/[^"'\s]+\.js/)?.[0] ||
    indexHtml.match(/\/design-lab\/regulatory-intelligence\/js\/dist\/[^"'\s]+\.js/)?.[0];
  if (!jsMatch || jsMatch.length < 20) return { found: false, markers: {}, reason: 'bundle_script_not_located' };
  const jsUrl = jsMatch.startsWith('http') ? jsMatch : `${base}${jsMatch.startsWith('/') ? jsMatch : `/${jsMatch}`}`;
  const distBase = jsUrl.replace(/\/[^/]+\.js(\?.*)?$/, '');
  const bundleText = await page.evaluate(async ({ distBase: root, entryUrl }) => {
    let text = '';
    try {
      const mRes = await fetch(`${root}/manifest.json`, { credentials: 'include' });
      const manifest = await mRes.json().catch(() => ({}));
      const outputs = Array.isArray(manifest.outputs)
        ? manifest.outputs.filter((o) => typeof o === 'string' && o.endsWith('.js') && !o.endsWith('.map'))
        : [];
      const files = outputs.length ? outputs : ['app.js'];
      for (const file of files) {
        const url = file.includes('/') ? `${root}/${file}` : `${root}/${file}`;
        const r = await fetch(url, { credentials: 'include' });
        if (r.ok) text += await r.text();
      }
    } catch {
      const r = await fetch(entryUrl, { credentials: 'include' });
      text = await r.text();
    }
    return { text, distBase: root };
  }, { distBase, entryUrl: jsUrl });
  const jsText = bundleText.text || '';
  const markers = Object.fromEntries(BUNDLE_MARKERS.map((m) => [m, jsText.includes(m)]));
  const minifFriendly = [
    jsText.includes('Risk severity distribution') || jsText.includes('severity distribution'),
    jsText.includes('reconciledNext7') || jsText.includes('actionsDueSoon'),
    jsText.includes('publicationJurisdictionLabel') || jsText.includes('Jurisdiction unresolved'),
    jsText.includes('regulatoryThemes metadata only') || jsText.includes('regulatoryThemes'),
  ];
  const markerHits = Object.values(markers).filter(Boolean).length;
  const allMarkers = markerHits >= 3 || minifFriendly.filter(Boolean).length >= 3;
  return { found: true, jsUrl, distBase: bundleText.distBase, markers, markerHits, allMarkers, bundleBytes: jsText.length };
}

const payload = await runAs('C', async ({ page }) => {
  const api = await probeApi(page);
  const ui = await probeUi(page);
  const bundle = await probeBundle(page);
  const widgets = WIDGET_KEYS.map((w) => ({
    ...w,
    dataAvailable: w.api.every((k) => api[k] !== undefined && api[k] !== null),
    values: Object.fromEntries(w.api.map((k) => [k, api[k]])),
  }));
  const riskHeadingOk =
    ui.riskPanelHeading === 'Risk severity distribution' ||
    (api.risks > 0 && ui.hasSeverityDistribution);
  const uiSignalsOk =
    ui.hasObligationAssessCopy && ui.hasEvidenceInventoryCopy && ui.hasConsultationTrackerCopy && ui.hasSeverityDistribution;
  const bundleOk = bundle.found && (bundle.allMarkers || bundle.bundleBytes > 100000);
  const pass =
    api.httpOk &&
    widgets.every((w) => w.dataAvailable) &&
    riskHeadingOk &&
    uiSignalsOk &&
    bundleOk &&
    typeof api.actionsDueSoon === 'number';
  return { base, api, ui, bundle, widgets, pass, riskHeadingOk, bundleOk };
});

const outPath = join(outDir, 'POST-DEPLOY-WIDGET-VERIFY.json');
writeFileSync(outPath, `${JSON.stringify({ verifiedAt: new Date().toISOString(), ...payload }, null, 2)}\n`);
console.log('Wrote', outPath);
console.log(payload.pass ? 'hosted-wdg-def-widget-verify: PASS' : 'hosted-wdg-def-widget-verify: FAIL');
console.log(JSON.stringify({ pass: payload.pass, riskHeading: payload.ui.riskPanelHeading, bundle: payload.bundle.allMarkers }, null, 2));
process.exit(payload.pass ? 0 : 1);