/**
 * Deterministic KPI reconciliation evidence for operational dashboard (no fabricated totals).
 */
import { getState, getViewPublications, getViewChanges } from '../store.js';
import { getConnectedCatalogue } from '../platform/connected-catalogue.js';
import { concept1MonthlySeries, countOpenRemediation, countOpenChanges } from './concept1-metrics.js';
import {
  analysePublicationPublishedDates,
  buildPublicationTypeDoughnutSegments,
  publicationTypeDisplayLabel,
} from './concept1-publication-analytics.js';

function countByType(pubs) {
  const map = new Map();
  for (const p of pubs) {
    const k = publicationTypeDisplayLabel(p);
    map.set(k, (map.get(k) || 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

function sumTopTypes(pubs, n = 6) {
  return countByType(pubs)
    .slice(0, n)
    .reduce((s, [, v]) => s + v, 0);
}

function pubsWithDateInLastSixMonths() {
  const { months } = concept1MonthlySeries();
  const sumBars = months.reduce((s, row) => s + row.bar, 0);
  return { sumBars, monthLabels: months.map((m) => m.label) };
}

/** Returns evidence objects keyed by KPI for audit registers and inline footnotes. */
export function buildKpiReconciliationEvidence(m) {
  const pubs = getViewPublications();
  const ts = m.tenantSummary;
  const stats = m.stats || {};
  const cat = getConnectedCatalogue(getState());
  const pubEvidence = pubsWithDateInLastSixMonths();
  const catalogueTotal = m.catalogueCount ?? stats.catalogueCount ?? pubs.length;
  const publicationDateInvestigation = analysePublicationPublishedDates(pubs);
  const typeDoughnut = buildPublicationTypeDoughnutSegments(pubs, { topN: 5, catalogueTotal });
  return {
    publications: {
      kpiValue: catalogueTotal,
      source: 'In-scope catalogue',
      registerHref: '#/library',
      chartSixMonthBarSum: pubEvidence.sumBars,
      chartSixMonthWindow: pubEvidence.monthLabels,
      publicationsWithoutPublishedDate: publicationDateInvestigation.withoutPublishedDate,
      publicationDateInvestigation,
      typeDoughnutReconciled: typeDoughnut.reconciled,
      typeDoughnutTotal: typeDoughnut.catalogueTotal,
      typeDoughnutOtherCount: typeDoughnut.otherCount,
      chartTop6TypeSum: sumTopTypes(pubs, 6),
      chartFullTypeSum: countByType(pubs).reduce((s, [, v]) => s + v, 0),
      reconciled: typeDoughnut.reconciled && pubEvidence.sumBars <= catalogueTotal,
      note: 'Publications KPI is the full catalogue. Type doughnut includes an Other slice so values sum to the KPI. Monthly trend uses published dates only.',
    },
    changes: {
      kpiValue: m.connected ? ts?.changesOpen ?? countOpenChanges() : countOpenChanges(),
      source: m.connected ? 'GET /api/ri-lab/dashboard.summary.changesOpen' : 'getViewChanges() open statuses',
      registerHref: '#/changes',
      materialOpen: m.materialOpenCount ?? stats.materialChanges ?? null,
    },
    obligations: {
      kpiValue: m.connected ? ts?.obligationsActive ?? stats.obligationCount : stats.openObligations,
      source: m.connected
        ? 'GET /api/ri-lab/dashboard.summary.obligationsActive (ACTIVE_OBLIGATION statuses)'
        : 'scenario obligations',
      registerHref: '#/obligations',
      overdue: ts?.obligationsOverdue ?? stats.oblOverdue ?? null,
      loadedRows: cat.obligations?.length ?? 0,
    },
    impacts: {
      kpiValue: m.connected
        ? (ts?.impactsInReview ?? 0) + (ts?.impactsInProgress ?? 0)
        : (stats.iaDraft ?? 0) + (stats.iaReview ?? 0) + (stats.iaApproval ?? 0),
      source: m.connected
        ? 'dashboard.summary impactsInReview + impactsInProgress'
        : 'scenario assessments by status',
      registerHref: '#/assessments',
      loadedRows: cat.impactAssessments?.length ?? 0,
    },
    risks: {
      kpiValue: m.connected ? ts?.risksOpen ?? 0 : stats.risksLinked,
      source: m.connected ? 'dashboard.summary.risksOpen (non-CLOSED/ACCEPTED)' : 'scenario',
      registerHref: '#/risks',
      loadedRows: cat.risks?.length ?? 0,
    },
    controls: {
      kpiValue: null,
      attentionCount: m.connected ? 'computed from controls register fail/ineffective' : 'scenario',
      tracked: ts?.controlsTracked ?? null,
      source: 'Register scan for attention; API also exposes controlsTracked',
      registerHref: '#/controls',
      loadedRows: cat.controls?.length ?? 0,
    },
    assurance: {
      kpiValue: null,
      source: 'Assurance reviews register fail/overdue next review; API assuranceOpen when rows absent',
      registerHref: '#/assurance',
      loadedRows: cat.assuranceReviews?.length ?? 0,
      apiOpen: ts?.assuranceOpen ?? null,
    },
    remediation: {
      kpiValue: countOpenRemediation(m),
      source: 'Open actions from tenant-governance register, else findingsOpen+actionsOverdue from dashboard API',
      registerHref: '#/issues',
      loadedActions: cat.actions?.length ?? 0,
      apiOverdue: ts?.actionsOverdue ?? null,
      apiFindingsOpen: ts?.findingsOpen ?? null,
    },
  };
}