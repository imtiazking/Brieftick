#!/usr/bin/env node
/** Read-only probe — per UAT persona / organisation for WDG-DEF dashboard widgets. */
import dotenv from 'dotenv';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFileSync, mkdirSync } from 'node:fs';
import { runAs } from '../uat/staging-user-sessions.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const platformRoot = join(__dirname, '..', '..');
const repoRoot = join(platformRoot, '..', '..');
dotenv.config({ path: join(platformRoot, '.env.local') });

const base = (process.env.FORGENIQ_UAT_BASE_URL || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const outDir = join(repoRoot, 'docs', 'uat', 'evidence', 'wdg-def-dashboard-2026-12-02');
mkdirSync(outDir, { recursive: true });

async function probe(page, persona) {
  const get = async (path) => {
    const res = await page.evaluate(async (p) => {
      const r = await fetch(p, { credentials: 'include', headers: { Accept: 'application/json' } });
      const b = await r.json().catch(() => ({}));
      return { status: r.status, ok: r.ok, body: b };
    }, `${base}/api/ri-lab${path}`);
    return res;
  };
  const session = await get('/session');
  const work = await get('/tenant-work?dataScope=operational');
  const gov = await get('/tenant-governance?dataScope=operational');
  const pubs = await get('/publications?dataScope=operational&limit=500');
  const dash = await get('/dashboard?dataScope=operational');
  const consultApi = await get('/consultations');
  const watch = await get('/watchlists/matches?limit=12');
  const w = work.body || {};
  const g = gov.body || {};
  const p = pubs.body || {};
  const consultList = consultApi.body?.consultations || [];
  const consultByPub = new Set(consultList.map((c) => c.publicationId).filter(Boolean));
  const consultWithClose = consultList.filter(
    (c) => c.consultationClosingDate || c.responseDeadline,
  ).length;
  const materialOpen = (w.changes || []).filter(
    (c) =>
      /^(HIGH|CRITICAL)/i.test(String(c.materiality || '')) &&
      !/^(IMPLEMENTED|CLOSED|COMPLETE)/i.test(String(c.statusCode || c.status || '')),
  );
  const risks = w.risks?.length ? w.risks : g.risks || [];
  const controls = w.controls?.length ? w.controls : g.controls || [];
  const oblLinks = controls.filter((c) => (c.obligationIds || []).length).length;
  const obls = w.obligations || [];
  const oblWithEv = obls.filter((o) => (o.evidenceIds || []).length > 0).length;
  const sb = session.body || {};
  return {
    persona,
    base,
    organisation: {
      id: sb.organisationId || null,
      name: sb.organisationName || null,
      role: sb.role || null,
    },
    counts: {
      obligations: w.obligationCount ?? obls.length,
      obligationsWithEvidenceIds: oblWithEv,
      changes: w.changeCount ?? (w.changes || []).length,
      materialOpenHigh: materialOpen.length,
      risks: risks.length,
      controls: controls.length,
      controlsWithObligationIds: oblLinks,
      policies: g.policyCount ?? (g.policies || []).length,
      evidence: g.evidenceCount ?? (g.evidence || []).length,
      assuranceReviews: g.assuranceReviewCount ?? (g.assuranceReviews || []).length,
      publicationsInView: (p.publications || []).length,
      consultationTrackerTotal: consultApi.body?.total ?? consultByPub.size,
      consultationTrackerWithClosingDate: consultWithClose,
      watchlistMatches: Array.isArray(watch.body?.matches) ? watch.body.matches.length : 0,
    },
    dashboardSummary: dash.body?.summary || null,
    http: {
      session: session.status,
      work: work.status,
      gov: gov.status,
      pubs: pubs.status,
      dash: dash.status,
      consultations: consultApi.status,
    },
  };
}

const personas = (process.env.WDG_PROBE_PERSONAS || 'A,B,C').split(',').map((s) => s.trim()).filter(Boolean);
const results = [];
for (const persona of personas) {
  try {
    const row = await runAs(persona, async ({ page }) => probe(page, persona));
    results.push(row);
    console.log(persona, row.organisation?.name || row.organisation?.id, JSON.stringify(row.counts));
  } catch (e) {
    results.push({ persona, error: String(e?.message || e) });
    console.error(persona, 'probe failed', e?.message || e);
  }
}

const outPath = join(outDir, 'WIDGET-DATA-COUNTS-BY-ORG.json');
writeFileSync(
  outPath,
  `${JSON.stringify({ capturedAt: new Date().toISOString(), base, organisations: results }, null, 2)}\n`,
);
writeFileSync(
  join(outDir, 'WIDGET-DATA-COUNTS.json'),
  `${JSON.stringify(
    {
      capturedAt: new Date().toISOString(),
      base,
      note: 'Deprecated single-tenant file — use WIDGET-DATA-COUNTS-BY-ORG.json',
      organisations: results,
    },
    null,
    2,
  )}\n`,
);
console.log('Wrote', outPath);