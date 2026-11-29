/**
 * Concept 1 — KPI mapping and trend buckets from real operational / staging data only.
 */
import { esc } from './data.js';
import { getViewPublications, getViewChanges } from '../store.js';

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
};

function movement({ count, label, tone }) {
  if (count == null || !Number.isFinite(count)) return null;
  return { count, label: label || '7d', tone: tone || (count > 0 ? 'up' : count < 0 ? 'down' : 'neutral') };
}

export function buildConcept1Kpis(m) {
  const stats = m.stats || {};
  if (m.connected) {
    const changesTotal = stats.regulatoryChangesCount ?? getViewChanges().length;
    const obligations = stats.obligationCount ?? 0;
    return [
      {
        key: 'publications',
        label: 'Publications',
        value: m.catalogueCount ?? stats.catalogueCount ?? 0,
        border: 'gold',
        icon: KPI_ICONS.publications,
        movement: movement({
          count: stats.publishedThisWeek ?? stats.detectedThisWeek ?? null,
          label: 'this week',
          tone: 'up',
        }),
      },
      {
        key: 'changes',
        label: 'Regulatory Changes',
        value: changesTotal,
        border: 'teal',
        icon: KPI_ICONS.changes,
        movement: movement({
          count: stats.materialChanges ?? m.materialOpenCount ?? null,
          label: 'material open',
          tone: stats.materialChanges > 0 ? 'warn' : 'neutral',
        }),
      },
      {
        key: 'obligations',
        label: 'Obligations',
        value: obligations,
        border: 'emerald',
        icon: KPI_ICONS.obligations,
        movement: m.tenantSummary?.obligationsOverdue
          ? movement({ count: m.tenantSummary.obligationsOverdue, label: 'overdue', tone: 'down' })
          : null,
      },
      {
        key: 'risks',
        label: 'Open Risks',
        value: m.tenantSummary?.risksOpen ?? m.secondary.find((x) => x.label === 'Open risks')?.value ?? 0,
        border: 'amber',
        icon: KPI_ICONS.risks,
        movement: null,
      },
      {
        key: 'remediation',
        label: 'Open Remediation',
        value: m.tenantSummary?.findingsOpen ?? 0,
        border: 'risk',
        icon: KPI_ICONS.remediation,
        movement: null,
      },
    ];
  }
  return [
    {
      key: 'publications',
      label: 'Publications',
      value: m.catalogueCount ?? stats.catalogueCount ?? 0,
      border: 'gold',
      icon: KPI_ICONS.publications,
      movement: movement({ count: stats.newWeek ?? null, label: '7d', tone: 'up' }),
    },
    {
      key: 'changes',
      label: 'Regulatory Changes',
      value: stats.newChanges ?? getViewChanges().length,
      border: 'teal',
      icon: KPI_ICONS.changes,
      movement: movement({
        count: m.materialOpenCount ?? null,
        label: 'material open',
        tone: m.materialOpenCount > 0 ? 'warn' : 'neutral',
      }),
    },
    {
      key: 'obligations',
      label: 'Obligations',
      value: stats.openObligations ?? 0,
      border: 'emerald',
      icon: KPI_ICONS.obligations,
      movement: stats.oblOverdue
        ? movement({ count: stats.oblOverdue, label: 'overdue', tone: 'down' })
        : null,
    },
    {
      key: 'risks',
      label: 'Open Risks',
      value: stats.risksLinked ?? m.secondary.find((x) => x.label === 'Risks linked')?.value ?? 0,
      border: 'amber',
      icon: KPI_ICONS.risks,
      movement: null,
    },
    {
      key: 'remediation',
      label: 'Open Remediation',
      value: stats.actionsOpen ?? 0,
      border: 'risk',
      icon: KPI_ICONS.remediation,
      movement: stats.actionsOverdue
        ? movement({ count: stats.actionsOverdue, label: 'overdue actions', tone: 'down' })
        : null,
    },
  ];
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