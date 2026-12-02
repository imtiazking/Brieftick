#!/usr/bin/env node
/**
 * Pre/post deploy — 35-widget catalogue coverage + API anchors for connected Concept 1.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { runAs } from '../uat/staging-user-sessions.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const platformRoot = join(repo, 'apps/platform');
dotenv.config({ path: join(platformRoot, '.env.local') });

const outDir = join(repo, 'docs/uat/evidence/wdg-def-dashboard-2026-12-02');
mkdirSync(outDir, { recursive: true });

const catalogPath = join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts/concept1-widget-catalog.js');
const catalogSrc = readFileSync(catalogPath, 'utf8');
const widgetKeys = [...catalogSrc.matchAll(/key:\s*'([^']+)'/g)].map((m) => m[1]);
function parseCatalogWidgets(src) {
  const widgets = [];
  for (const chunk of src.split(/key:\s*'/).slice(1)) {
    const key = chunk.match(/^([^']+)/)?.[1];
    if (!key) continue;
    widgets.push({
      key,
      slideId: chunk.match(/slideId:\s*'([^']+)'/)?.[1] || null,
      panelType: chunk.match(/panelType:\s*'([^']+)'/)?.[1] || null,
      kind: chunk.match(/kind:\s*'([^']+)'/)?.[1] || 'slide',
    });
  }
  return widgets;
}
const catalogWidgets = parseCatalogWidgets(catalogSrc);
const slideIds = catalogWidgets.map((w) => w.slideId).filter(Boolean);
const workspace = readFileSync(join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts/concept1-workspace.js'), 'utf8');

const carousel = readFileSync(join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts/concept1-carousel-data.js'), 'utf8');
const row4 = readFileSync(join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts/concept1-row4-data.js'), 'utf8');
const connected = readFileSync(
  join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts/concept1-connected-widgets.js'),
  'utf8',
);

const base = (process.env.FORGENIQ_UAT_BASE_URL || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');

const staticChecks = {
  widgetCatalogCount: widgetKeys.length === 35,
  slidesInRow4OrCarousel: slideIds.every((id) => row4.includes(`id: '${id}'`) || carousel.includes(`id: '${id}'`)),
  complianceReconcile: connected.includes('reconciledNext7') && connected.includes('actionsDueSoon'),
  themesConnectedOnlyMetadata: (() => {
    const themeFn = connected.match(
      /export function regulatoryThemeCounts[\s\S]*?export function connectedAttentionHotspotsWeighted/,
    )?.[0];
    const branch = themeFn?.split('if (connected) {')[1]?.split('return [')[0] || '';
    return branch.includes('regulatoryThemes') && !branch.includes('p.topic');
  })(),
  jurisdictionHelper: connected.includes('publicationJurisdictionLabel'),
};

const widgetMatrix = catalogWidgets.map((w) => {
  const wired =
    (w.slideId && (row4.includes(`id: '${w.slideId}'`) || carousel.includes(`id: '${w.slideId}'`))) ||
    (w.panelType &&
      (row4.includes(w.panelType) ||
        carousel.includes(w.panelType) ||
        workspace.includes(w.panelType) ||
        workspace.includes(`'${w.panelType}'`)));
  return { ...w, renderWired: Boolean(wired) };
});

async function probeDashboard(page) {
  const get = (path) =>
    page.evaluate(async (url) => {
      const r = await fetch(url, { credentials: 'include', headers: { Accept: 'application/json' } });
      const b = await r.json().catch(() => ({}));
      return { status: r.status, body: b };
    }, `${base}/api/ri-lab${path}`);
  const dash = await get('/dashboard?dataScope=operational');
  const summary = dash.body?.summary || {};
  return {
    actionsDueSoon: summary.actionsDueSoon ?? null,
    obligationsActive: summary.obligationsActive ?? null,
    risksOpen: summary.risksOpen ?? null,
    httpOk: dash.status === 200,
  };
}

const personas = (process.env.WDG_PROBE_PERSONAS || 'A,B,C').split(',').map((s) => s.trim());
const apiByPersona = [];
for (const persona of personas) {
  try {
    const row = await runAs(persona, async ({ page }) => {
      const api = await probeDashboard(page);
      return { persona, ...api };
    });
    apiByPersona.push(row);
  } catch (e) {
    apiByPersona.push({ persona, error: String(e?.message || e) });
  }
}

const allWired = widgetMatrix.every((w) => w.renderWired);
const staticPass = Object.values(staticChecks).every(Boolean) && allWired;
const apiPass = apiByPersona.length > 0 && apiByPersona.every((r) => !r.error && r.httpOk);
const pass = staticPass && apiPass;

const payload = {
  verifiedAt: new Date().toISOString(),
  base,
  pass,
  staticChecks,
  widgetMatrix,
  apiByPersona,
  notes: {
    complianceDeadlines:
      'Next 7 days bucket reconciles dashboard summary actionsDueSoon when register/calendar action dates undercount.',
    emergingThemes: 'Connected mode uses regulatoryThemes only; consultation-date topic strings excluded.',
    jurisdiction: 'See JURISDICTION-UK-API-HARDCODE-IMPACT.md for API UK hardcode vs dashboard mitigation.',
  },
};

writeFileSync(join(outDir, 'WDG-DEF-35-WIDGET-ACCEPTANCE.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(pass ? 'wdg-def-35-widget-acceptance: PASS' : 'wdg-def-35-widget-acceptance: FAIL');
console.log(JSON.stringify({ pass, widgetCount: widgetKeys.length, allWired, staticChecks }, null, 2));
process.exit(pass ? 0 : 1);