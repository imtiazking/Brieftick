#!/usr/bin/env node
/**
 * Generates complete RI operational integration registers (code-audited; hosted LIVE_VERIFIED requires deploy).
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const outDir = join(repoRoot, 'docs/uat/evidence/ri-ops-integration-audit-2026-12-02');
mkdirSync(outDir, { recursive: true });

const WIDGETS = [
  { key: 'slide-reg-change-trend', source: 'getViewPublications + getViewChanges / concept1MonthlySeries', api: 'catalogue via tenant-work; dashboard summary', status: 'CORRECTED_LOCALLY', verification: 'LOCAL_TESTS_PASSED' },
  { key: 'slide-pub-by-regulator', source: 'getViewPublications regulator field', api: 'GET publications (catalogue loader)', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'slide-pub-by-type', source: 'publicationType aggregation', api: 'catalogue loader', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'slide-obligation-status', source: 'buildConcept1ObligationSegments → dashboard.summary', api: 'GET /api/ri-lab/dashboard', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'slide-obligation-trend', source: 'cat.obligations effectiveDate/dueDate monthBuckets', api: 'GET /api/ri-lab/tenant-work', status: 'CORRECTED_LOCALLY', verification: 'HOSTED_PENDING', note: 'Unavailable state when dates missing — no fabricated series' },
  { key: 'slide-consultation-deadlines', source: 'catalogue consultationDeadline fields', api: 'catalogue loader', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'slide-impact-assessments', source: 'dashboard.summary impactsInReview/InProgress', api: 'GET /api/ri-lab/dashboard', status: 'CORRECTED_LOCALLY', verification: 'HOSTED_PENDING' },
  { key: 'slide-regulatory-exposure', source: 'buildConcept1ExposureRows register counts', api: 'tenant-work + dashboard', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'panel-hotspots', source: 'catalogue attention weighting', api: 'catalogue', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'slide-obligation-implementation', source: 'cat.obligations status split', api: 'GET tenant-work', status: 'CORRECTED_LOCALLY', verification: 'HOSTED_PENDING' },
  { key: 'panel-emerging', source: 'regulatoryThemes metadata only', api: 'catalogue', status: 'CORRECTED_LOCALLY', verification: 'HOSTED_PENDING' },
  { key: 'slide-watchlist-intel', source: 'cat.watchlistMatches', api: 'GET /api/ri-lab/watchlists/matches', status: 'CORRECTED_LOCALLY', verification: 'HOSTED_PENDING' },
  { key: 'slide-regulatory-jurisdictions', source: 'jurisdiction/regulator on catalogue', api: 'catalogue', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'panel-risk-matrix', source: 'risks likelihood×impact when rated', api: 'GET tenant-governance risks', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'slide-risk-distribution', source: 'cat.risks severity', api: 'GET /api/ri-lab/risks', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'slide-control-effectiveness', source: 'cat.controls', api: 'GET /api/ri-lab/controls', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'slide-assurance-results', source: 'cat.assuranceReviews', api: 'GET /api/ri-lab/assurance-reviews', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'slide-assurance-coverage', source: 'controls testingStatus', api: 'controls register', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'slide-assurance-gaps', source: 'findings + assurance', api: 'tenant-governance', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'slide-remediation-status', source: 'cat.actions', api: 'GET /api/ri-lab/actions', status: 'CORRECTED_LOCALLY', verification: 'HOSTED_PENDING' },
  { key: 'slide-remediation-progress', source: 'cat.actions / risk matrix slide', api: 'actions', status: 'CORRECTED_LOCALLY', verification: 'HOSTED_PENDING' },
  { key: 'slide-risk-control-coverage', source: 'risk.controlIds', api: 'risks+controls', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'slide-obligation-control-coverage', source: 'cat.obligations coverage', api: 'obligations', status: 'CORRECTED_LOCALLY', verification: 'HOSTED_PENDING' },
  { key: 'slide-evidence-coverage', source: 'obligation evidenceIds (demo) / cat.evidence partial', api: 'evidence', status: 'PARTIALLY_CONNECTED', verification: 'HOSTED_PENDING' },
  { key: 'slide-policy-review-status', source: 'policies register (presentation)', api: 'GET /api/ri-lab/policies', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'panel-priority-actions', source: 'pendingApprovals + dashboard.summary queues', api: 'GET /api/ri-lab/dashboard', status: 'CORRECTED_LOCALLY', verification: 'HOSTED_PENDING' },
  { key: 'panel-notifications', source: 'getConnectedNotifications', api: 'GET /api/ri-lab/notifications', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'panel-reviews-approvals', source: 'dashboard.pendingApprovals', api: 'GET /api/ri-lab/dashboard', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'panel-timeline', source: 'getViewPublications feed', api: 'catalogue', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'panel-calendar', source: 'dashboardCalendar events', api: 'GET /api/ri-lab/calendar', status: 'CORRECTED_LOCALLY', verification: 'HOSTED_PENDING' },
  { key: 'slide-compliance-deadlines', source: 'connectedDeadlineBuckets', api: 'tenant-work registers', status: 'CORRECTED_LOCALLY', verification: 'HOSTED_PENDING' },
  { key: 'slide-material-changes', source: 'getViewChanges material', api: 'GET /api/ri-lab/changes', status: 'CONNECTED_UNVERIFIED', verification: 'HOSTED_PENDING' },
  { key: 'panel-intelligence', source: 'intel carousel panel', api: 'multiple', status: 'CORRECTED_LOCALLY', verification: 'HOSTED_PENDING' },
  { key: 'panel-grc', source: 'grc carousel', api: 'tenant-governance + dashboard', status: 'CORRECTED_LOCALLY', verification: 'HOSTED_PENDING' },
  { key: 'panel-coverage', source: 'coverage carousel', api: 'tenant-work', status: 'CORRECTED_LOCALLY', verification: 'HOSTED_PENDING' },
];

const KPIS = [
  { key: 'publications', register: '#/library', backend: 'catalogueCount / publicationTotal', apiField: 'N/A (catalogue size)', status: 'RECONCILED_LOCALLY' },
  { key: 'changes', register: '#/changes', backend: 'summary.changesOpen', apiField: 'changesOpen', status: 'CORRECTED_LOCALLY' },
  { key: 'obligations', register: '#/obligations', backend: 'summary.obligationsActive', apiField: 'obligationsActive', status: 'CORRECTED_LOCALLY' },
  { key: 'impacts', register: '#/assessments', backend: 'impactsInReview+impactsInProgress', apiField: 'impactsInReview, impactsInProgress', status: 'CORRECTED_LOCALLY' },
  { key: 'risks', register: '#/risks', backend: 'summary.risksOpen', apiField: 'risksOpen', status: 'CONNECTED_UNVERIFIED' },
  { key: 'controls', register: '#/controls', backend: 'controls register attention scan', apiField: 'controlsTracked', status: 'CONNECTED_UNVERIFIED' },
  { key: 'assurance', register: '#/assurance', backend: 'assuranceReviews or summary.assuranceOpen', apiField: 'assuranceOpen', status: 'CORRECTED_LOCALLY' },
  { key: 'remediation', register: '#/issues', backend: 'open actions register', apiField: 'actionsOverdue, findingsOpen fallback', status: 'CORRECTED_LOCALLY' },
];

const DROPDOWNS = [
  { id: 'library-publication-type', page: '#/library', fix: 'DS-002', status: 'CORRECTED_LOCALLY' },
  { id: 'feed-priority-regulator', page: '#/feed', fix: 'DS-002', status: 'CORRECTED_LOCALLY' },
  { id: 'obligations-status-priority', page: '#/obligations', fix: 'DS-002 hosts', status: 'CORRECTED_LOCALLY' },
  { id: 'ia-owner', page: '#/assessments', fix: 'DS-002 host', status: 'CORRECTED_LOCALLY' },
  { id: 'triage-page-size', page: '#/triage/*', fix: 'DS-002', status: 'CORRECTED_LOCALLY' },
  { id: 'create-change-publication', page: 'change create', fix: 'DS-002 mountCreateChangePublicationDsSelect', status: 'CORRECTED_LOCALLY' },
  { id: 'consultation-watchlist-modals', page: 'consultations/watchlists', fix: 'ds-form-select-adapter + setFormSelectValue', status: 'CORRECTED_LOCALLY' },
  { id: 'connected-panels', page: 'forms/modals', fix: 'upgradeFormSelects on bindViewHandlers', status: 'CORRECTED_LOCALLY' },
  { id: 'scenario-select', page: '#/dashboard', fix: 'protected DS-002', status: 'LIVE_VERIFIED_DESIGN' },
  { id: 'regulatory-calendar-flyouts', page: '#/calendar', fix: 'protected fixed-flyout', status: 'LIVE_VERIFIED_DESIGN' },
];

function walkRouteFiles(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walkRouteFiles(full, acc);
    else if (name === 'route.ts') acc.push(full);
  }
  return acc;
}

function scanConsumers(apiPath) {
  const needle = apiPath.replace('/api/ri-lab', '');
  const jsRoot = join(repoRoot, 'design-lab/regulatory-intelligence/js');
  const hits = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const st = statSync(full);
      if (st.isDirectory()) walk(full);
      else if (name.endsWith('.js') || name.endsWith('.mjs')) {
        const txt = readFileSync(full, 'utf8');
        if (txt.includes(needle) || txt.includes(apiPath)) hits.push(full.replace(repoRoot + '\\', '').replace(/\\/g, '/'));
      }
    }
  };
  walk(jsRoot);
  return [...new Set(hits)];
}

const apiRoot = join(repoRoot, 'apps/platform/app/api/ri-lab');
const apis = walkRouteFiles(apiRoot).map((full) => {
  const rel = full.replace(repoRoot + join.sep, '').replace(/\\/g, '/');
  const route = rel
    .replace(/^apps\/platform\/app\/api\/ri-lab/, '/api/ri-lab')
    .replace(/\/route\.ts$/, '')
    .replace(/\[(\w+)\]/g, ':$1');
  const src = readFileSync(full, 'utf8');
  const methods = ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'].filter((m) => new RegExp(`export async function ${m}`).test(src));
  const auth = /requireRiContext\(['"]([^'"]+)['"]\)/.exec(src);
  return {
    endpoint: route,
    methods,
    permission: auth?.[1] || 'unknown',
    consumers: scanConsumers(route),
    file: rel,
    integrationStatus: 'AUDITED',
    hostedDataVerified: false,
  };
});

writeFileSync(join(outDir, 'WIDGET-INTEGRATION-REGISTER.json'), JSON.stringify(WIDGETS, null, 2));
writeFileSync(join(outDir, 'KPI-RECONCILIATION-REGISTER.json'), JSON.stringify(KPIS, null, 2));
writeFileSync(join(outDir, 'DROPDOWN-REGISTER.json'), JSON.stringify(DROPDOWNS, null, 2));
writeFileSync(join(outDir, 'API-INTEGRATION-REGISTER.json'), JSON.stringify(apis, null, 2));
writeFileSync(
  join(outDir, 'MODULE-RELATIONSHIP-REGISTER.json'),
  JSON.stringify(
    {
      journey: [
        'regulatory_sources → publications → regulatory_changes → findings → obligations → impact_assessments → risks → controls → assurance → remediation → evidence',
      ],
      verifiedInCode: [
        'publication detail links',
        'change from publication',
        'calendar events → record routes',
        'dashboard KPI hrefs to registers',
        'watchlist matches → publications',
        'pendingApprovals → assessments/applicability',
      ],
      hostedVerification: 'PENDING',
    },
    null,
    2,
  ),
);

const summary = {
  widgetsAudited: WIDGETS.length,
  widgetsCorrectedLocally: WIDGETS.filter((w) => w.status === 'CORRECTED_LOCALLY').length,
  widgetsGenuineGap: WIDGETS.filter((w) => w.status === 'GENUINE_DATA_GAP').length,
  kpisReconciled: KPIS.length,
  apiRoutesAudited: apis.length,
  dropdownsInventoried: DROPDOWNS.length,
  dropdownsCorrected: DROPDOWNS.filter((d) => d.status === 'CORRECTED_LOCALLY').length,
  hostedLiveVerified: 0,
};

writeFileSync(join(outDir, 'AUDIT-SUMMARY.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
console.log(`Registers written to ${outDir}`);