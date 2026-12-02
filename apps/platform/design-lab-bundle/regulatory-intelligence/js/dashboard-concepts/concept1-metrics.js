/**
 * Concept 1 — KPI mapping and trend buckets from real operational / staging data only.
 */
import { esc } from './data.js';
import { getState, getViewPublications, getViewChanges, scenarioFilter } from '../store.js';
import { getConnectedCatalogue } from '../platform/connected-catalogue.js';
import { slaStatus } from '../workflow-helpers.js';

const SVG_STROKE =
  'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"';

function icon(path) {
  return `<svg class="ri-dash-c1-kpi__icon" ${SVG_STROKE} aria-hidden="true">${path}</svg>`;
}

const KPI_ICONS = {
  publications: icon(
    '<path d="M20 7h-3a2 2 0 0 1-2-2V2"/><path d="M9 18a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h7l4 4v10a2 2 0 0 1-2 2Z"/>',
  ),
  changes: icon('<circle cx="5" cy="6" r="3"/><path d="M12 6h8"/><circle cx="19" cy="18" r="3"/><path d="M12 18H4"/>'),
  obligations: icon(
    '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M8 11h.01"/>',
  ),
  risks: icon(
    '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
  ),
  remediation: icon('<path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/>'),
  impact: icon(
    '<path d="M3 3v18h18"/><path d="M7 16V9"/><path d="M12 16V5"/><path d="M17 16v-3"/>',
  ),
  controls: icon(
    '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  ),
  assurance: icon(
    '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/><rect width="8" height="4" x="8" y="2" rx="1"/>',
  ),
};

export function countOpenChanges() {
  const ts = getConnectedDashboardMetricsFromState();
  if (ts?.changesOpen != null) return ts.changesOpen;
  return getViewChanges().filter((c) => !['Implemented', 'Closed', 'Complete'].includes(c.status || '')).length;
}

function getConnectedDashboardMetricsFromState() {
  const st = getState();
  return st.connectedCatalogue?.dashboardMetrics?.summary || null;
}

function countPendingAssessments(m, stats) {
  if (m.connected) {
    const ts = m.tenantSummary;
    if (!ts) return null;
    return (ts.impactsInReview ?? 0) + (ts.impactsInProgress ?? 0);
  }
  return (stats.iaDraft ?? 0) + (stats.iaReview ?? 0) + (stats.iaApproval ?? 0);
}

function countControlsAttention(m) {
  const st = getState();
  if (m.connected) {
    const controls = (getConnectedCatalogue(st).controls || []).filter(Boolean);
    return controls.filter((c) => {
      const blob = `${c.status || ''} ${c.testResult || ''} ${c.effectiveness || ''}`.toLowerCase();
      return /fail|ineffective|attention|overdue/.test(blob);
    }).length;
  }
  return scenarioFilter(st.controls).filter(
    (c) => c.testResult === 'Fail' || String(c.status || '').toLowerCase().includes('attention'),
  ).length;
}

const OPEN_ACTION_STATUSES = new Set(['OPEN', 'IN_PROGRESS', 'IN_REVIEW', 'DRAFT', 'OVERDUE']);

export function countOpenRemediation(m) {
  const st = getState();
  if (m.connected) {
    const actions = (getConnectedCatalogue(st).actions || []).filter((a) =>
      OPEN_ACTION_STATUSES.has(String(a.status || '').toUpperCase()),
    );
    if (actions.length) return actions.length;
    const ts = m.tenantSummary;
    if (ts) {
      const fromApi = (ts.findingsOpen ?? 0) + (ts.actionsOverdue ?? 0);
      if (fromApi > 0) return fromApi;
    }
    return ts?.findingsOpen ?? 0;
  }
  return m.stats?.actionsOpen ?? 0;
}

function countAssuranceAttention(m) {
  const st = getState();
  const reviews = m.connected
    ? getConnectedCatalogue(st).assuranceReviews || []
    : scenarioFilter(st.assuranceReviews || []);
  if (m.connected && !reviews.length && m.tenantSummary?.assuranceOpen != null) {
    return m.tenantSummary.assuranceOpen;
  }
  return reviews.filter((r) => {
    const status = String(r.reviewStatus || r.status || '').toLowerCase();
    if (status.includes('fail')) return true;
    if (r.nextReviewDate && slaStatus(r.nextReviewDate) === 'overdue') return true;
    return false;
  }).length;
}

function formatKpiValue(value) {
  if (value == null || value === 'unavailable') {
    return { display: '—', unavailable: true };
  }
  return { display: String(value), unavailable: false };
}

function movement({ count, label, tone }) {
  if (count == null || !Number.isFinite(count)) return null;
  return { count, label: label || '7d', tone: tone || (count > 0 ? 'up' : count < 0 ? 'down' : 'neutral') };
}

export function buildConcept1Kpis(m) {
  const stats = m.stats || {};
  if ((m.operational || m.suppressDemo) && !m.connected) {
    const unavailable = (key, label, href, border, icon) => ({
      key,
      label,
      href,
      display: '—',
      unavailable: true,
      value: '—',
      border,
      icon,
      movement: null,
    });
    return [
      unavailable('publications', 'Publications', '#/library', 'gold', KPI_ICONS.publications),
      unavailable('changes', 'Regulatory Changes', '#/changes', 'teal', KPI_ICONS.changes),
      unavailable('obligations', 'Obligations', '#/obligations', 'emerald', KPI_ICONS.obligations),
      unavailable('impacts', 'Impact Assessments', '#/assessments', 'teal', KPI_ICONS.impact),
      unavailable('risks', 'Open Risks', '#/risks', 'amber', KPI_ICONS.risks),
      unavailable('controls', 'Controls', '#/controls', 'emerald', KPI_ICONS.controls),
      unavailable('assurance', 'Assurance', '#/assurance', 'amber', KPI_ICONS.assurance),
      unavailable('remediation', 'Open Remediation', '#/issues', 'risk', KPI_ICONS.remediation),
    ];
  }
  const pubsVal = formatKpiValue(m.catalogueCount ?? stats.catalogueCount ?? 0);
  const changesVal = formatKpiValue(countOpenChanges());
  const obligationsVal = formatKpiValue(
    m.connected
      ? m.tenantSummary?.obligationsActive ?? stats.obligationCount ?? null
      : stats.openObligations ?? 0,
  );
  const impactsVal = formatKpiValue(countPendingAssessments(m, stats));
  const risksVal = formatKpiValue(
    m.connected
      ? m.tenantSummary?.risksOpen ?? m.secondary.find((x) => x.label === 'Open risks')?.value ?? 0
      : stats.risksLinked ?? m.secondary.find((x) => x.label === 'Risks linked')?.value ?? 0,
  );
  const controlsVal = formatKpiValue(countControlsAttention(m));
  const assuranceVal = formatKpiValue(countAssuranceAttention(m));
  const remediationVal = formatKpiValue(countOpenRemediation(m));

  const journey = [
    {
      key: 'publications',
      label: 'Publications',
      href: '#/library',
      ...pubsVal,
      value: pubsVal.display,
      border: 'gold',
      icon: KPI_ICONS.publications,
      movement: movement({
        count: m.connected ? stats.publishedThisWeek ?? stats.detectedThisWeek ?? null : stats.newWeek ?? null,
        label: m.connected ? 'this week' : '7d',
        tone: 'up',
      }),
    },
    {
      key: 'changes',
      label: 'Regulatory Changes',
      href: '#/changes',
      ...changesVal,
      value: changesVal.display,
      border: 'teal',
      icon: KPI_ICONS.changes,
      movement: movement({
        count: m.materialOpenCount ?? stats.materialChanges ?? null,
        label: 'material open',
        tone: (m.materialOpenCount ?? 0) > 0 ? 'warn' : 'neutral',
      }),
    },
    {
      key: 'obligations',
      label: 'Obligations',
      href: '#/obligations',
      ...obligationsVal,
      value: obligationsVal.display,
      border: 'emerald',
      icon: KPI_ICONS.obligations,
      movement: m.tenantSummary?.obligationsOverdue
        ? movement({ count: m.tenantSummary.obligationsOverdue, label: 'overdue', tone: 'down' })
        : stats.oblOverdue
          ? movement({ count: stats.oblOverdue, label: 'overdue', tone: 'down' })
          : null,
    },
    {
      key: 'impacts',
      label: 'Impact Assessments',
      href: '#/assessments',
      ...impactsVal,
      value: impactsVal.display,
      border: 'teal',
      icon: KPI_ICONS.impact,
      movement: null,
    },
    {
      key: 'risks',
      label: 'Open Risks',
      href: '#/risks',
      ...risksVal,
      value: risksVal.display,
      border: 'amber',
      icon: KPI_ICONS.risks,
      movement: null,
    },
    {
      key: 'controls',
      label: 'Controls',
      href: '#/controls',
      ...controlsVal,
      value: controlsVal.display,
      border: 'emerald',
      icon: KPI_ICONS.controls,
      movement: null,
    },
    {
      key: 'assurance',
      label: 'Assurance',
      href: '#/assurance',
      ...assuranceVal,
      value: assuranceVal.display,
      border: 'amber',
      icon: KPI_ICONS.assurance,
      movement: null,
    },
    {
      key: 'remediation',
      label: 'Open Remediation',
      href: '#/issues',
      ...remediationVal,
      value: remediationVal.display,
      border: 'risk',
      icon: KPI_ICONS.remediation,
      movement:
        m.tenantSummary?.actionsOverdue
          ? movement({ count: m.tenantSummary.actionsOverdue, label: 'overdue actions', tone: 'down' })
          : stats.actionsOverdue
            ? movement({ count: stats.actionsOverdue, label: 'overdue actions', tone: 'down' })
            : null,
    },
  ];
  return journey;
}

export function concept1PublicationTrendSeries() {
  const pubs = getViewPublications();
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 2);
    const count = pubs.filter((p) => p.publishedDate === iso).length;
    days.push({ iso, label, count });
  }
  const max = Math.max(1, ...days.map((d) => d.count));
  return { days, max, totalWeek: days.reduce((s, d) => s + d.count, 0) };
}

export function concept1ChangeTrendSeries() {
  const changes = getViewChanges();
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 2);
    const count = changes.filter((c) => {
      const raw = c.detectedAt || c.updatedAt || c.createdAt;
      return raw && String(raw).slice(0, 10) === iso;
    }).length;
    days.push({ iso, label, count });
  }
  const max = Math.max(1, ...days.map((d) => d.count));
  return { days, max };
}

export function formatConcept1Movement(mv) {
  if (!mv) return '';
  const prefix = mv.tone === 'down' ? '−' : mv.tone === 'up' && mv.count > 0 ? '+' : '';
  const val = Math.abs(mv.count);
  return `<p class="ri-dash-c1-kpi__delta ri-dash-c1-kpi__delta--${esc(mv.tone)}"><span class="ri-dash-c1-kpi__delta-num">${prefix}${esc(String(val))}</span> <span class="ri-dash-c1-kpi__delta-lbl">${esc(mv.label)}</span></p>`;
}

export function concept1MonthlySeries() {
  const pubs = getViewPublications();
  const changes = getViewChanges();
  const months = [];
  const anchor = new Date();
  anchor.setUTCDate(1);
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(anchor);
    d.setUTCMonth(anchor.getUTCMonth() - i);
    const y = d.getUTCFullYear();
    const mo = d.getUTCMonth();
    const label = d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
    const bar = pubs.filter((p) => {
      if (!p.publishedDate) return false;
      const [py, pm] = p.publishedDate.split('-').map(Number);
      return py === y && pm - 1 === mo;
    }).length;
    const line = changes.filter((c) => {
      const raw = c.detectedAt || c.updatedAt || c.createdAt;
      if (!raw) return false;
      const iso = String(raw).slice(0, 10);
      const [cy, cm] = iso.split('-').map(Number);
      return cy === y && cm - 1 === mo;
    }).length;
    months.push({ label, bar, line });
  }
  const sparse = months.every((m) => m.bar === 0 && m.line === 0);
  return { months, sparse };
}

export function buildConcept1ObligationSegments(m) {
  if (m.connected && m.tenantSummary) {
    return [
      { label: 'Overdue obligations', value: m.tenantSummary.obligationsOverdue ?? 0, color: '#EF6464' },
      { label: 'Open findings', value: m.tenantSummary.findingsOpen ?? 0, color: '#FFBE45' },
      { label: 'Impacts in review', value: m.tenantSummary.impactsInReview ?? 0, color: '#14B8A6' },
      { label: 'Pending approvals', value: m.tenantSummary.pendingApprovals ?? m.pendingApprovals?.length ?? 0, color: '#10D99B' },
    ];
  }
  const stats = m.stats || {};
  return [
    { label: 'Open obligations', value: stats.openObligations || 0, color: '#10D99B' },
    { label: 'Overdue', value: stats.oblOverdue || 0, color: '#EF6464' },
    { label: 'Upcoming deadlines', value: stats.upcomingDeadlines || 0, color: '#F5C451' },
    { label: 'In review', value: stats.iaReview || stats.oblInReview || 0, color: '#14B8A6' },
  ];
}

export function buildConcept1ExposureRows(m) {
  return (m.secondary || []).map((k) => ({ label: k.label, value: Number(k.value) || 0 }));
}