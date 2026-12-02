/**
 * Shared dashboard exploration model — same sources as operational viewDashboard.
 * No fabricated tenant metrics; unavailable APIs marked explicitly.
 */
import {
  getState,
  computeDashboardStats,
  getViewPublications,
  getViewChanges,
  getDashboardTraceBlocks,
} from '../store.js';
import { SCENARIOS } from '../seed-data.js';
import { formatDate } from '../components.js';
import { DEMO_TODAY } from '../workflow-helpers.js';
import { getConnectedCatalogue, getConnectedDashboardCalendar } from '../platform/connected-catalogue.js';
import { getConnectedDashboardMetrics } from '../platform/connected-notifications.js';
import { calendarEventHref } from '../platform/connected-calendar.js';
import { isConnectedBackendActive, isConnectedModeIntent } from '../platform/connected-mode.js';
import { esc } from '../components.js';
import { buildKpiReconciliationEvidence } from './concept1-kpi-reconciliation.js';

export { esc };

function mapConnectedDashboardCalendar(state) {
  const body = getConnectedDashboardCalendar(state);
  if (!body?.events) return null;
  const events = (body.events || []).map((e) => ({
    id: e.id,
    date: e.date,
    title: e.title,
    kind: e.kind,
    recordId: e.recordId,
    recordType: e.recordType,
    href: calendarEventHref(e),
    regulator: e.regulator || e.regulatorAcronym || '',
    status: e.status,
    dataProvenance: e.dataProvenance,
    eventSource: e.eventSource || 'derived',
    dateKind: e.dateKind || e.date_kind,
  }));
  if (!events.length) {
    return {
      available: true,
      from: body.from,
      to: body.to,
      window: body.window,
      events: [],
      emptyReason: `No dated regulatory events between ${body.from || '—'} and ${body.to || '—'}.`,
    };
  }
  return {
    available: true,
    from: body.from,
    to: body.to,
    window: body.window,
    events,
    workspaceHref: '#/calendar',
  };
}

function buildConnectedCalendarModel(s, connected) {
  const cat = getConnectedCatalogue(s);
  if (!connected) return null;
  if (cat.status !== 'ready') {
    return {
      available: false,
      reason: 'Tenant calendar data loads after the connected catalogue is ready.',
    };
  }
  const mapped = mapConnectedDashboardCalendar(s);
  if (mapped) return mapped;
  return {
    available: false,
    reason: 'Tenant regulatory calendar API did not return events for this session.',
  };
}

export function buildDashboardExplorationModel() {
  const s = getState();
  const connected = isConnectedBackendActive(s);
  const stats = computeDashboardStats();
  const scopedPubs = getViewPublications();
  const scopedChanges = getViewChanges();
  const materialOpen = connected
    ? scopedChanges.filter((c) => c.materiality === 'High' && !['Implemented', 'Closed', 'Complete'].includes(c.status))
    : scopedChanges.filter((c) => c.materiality === 'High' && c.status !== 'Complete');
  const catLoadedAt = connected ? getConnectedCatalogue(s).loadedAt : null;
  const dashApi = connected ? getConnectedDashboardMetrics(s) : null;
  const tenantSummary = dashApi?.summary;
  const pendingApprovals = dashApi?.pendingApprovals ?? [];
  const catalogueCount = connected
    ? stats.catalogueCount ?? getConnectedCatalogue(s).publicationTotal ?? scopedPubs.length
    : stats.catalogueCount ?? scopedPubs.length;

  const dataAsOfIso = connected
    ? (catLoadedAt || stats.latestRetrievedAt || new Date().toISOString()).slice(0, 10)
    : DEMO_TODAY;

  const headline = connected
    ? stats.catalogueLoading && catalogueCount == null
      ? 'Loading publications…'
      : `${catalogueCount} publication${catalogueCount === 1 ? '' : 's'} in your catalogue`
    : materialOpen.length > 0
      ? `${materialOpen.length} material change${materialOpen.length === 1 ? '' : 's'} require attention`
      : 'Regulatory implementation remains broadly controlled';

  const feed = connected
    ? [...scopedPubs].sort((a, b) => (b.publishedDate || '').localeCompare(a.publishedDate || '')).slice(0, 8)
    : scopedPubs
        .filter((p) => p.priority === 'High' || p.workflowStatus === 'Impact Review' || p.workflowStatus === 'Assessment Required')
        .slice(0, 8);

  const cal = connected
    ? buildConnectedCalendarModel(s, connected)
    : {
        available: true,
        events: (s.calendarEvents || []).filter((e) => e?.date),
        emptyReason: 'No dated events in the demonstration scenario window.',
      };

  const kpis = connected
    ? [
        { label: 'Catalogue publications', value: catalogueCount ?? scopedPubs.length, hint: 'regulatory_publications' },
        { label: 'Awaiting triage', value: tenantSummary?.publicationsAwaitingTriage ?? stats.notTriaged ?? 0, hint: 'organisation_publications' },
        { label: 'Pending approvals', value: tenantSummary?.pendingApprovals ?? pendingApprovals.length, hint: 'IN_REVIEW' },
        { label: 'Overdue obligations', value: tenantSummary?.obligationsOverdue ?? 0, hint: 'regulatory_obligations' },
        { label: 'Open findings', value: tenantSummary?.findingsOpen ?? 0, hint: 'findings register' },
      ]
  : [
        { label: 'Material changes', value: materialOpen.length, hint: 'High materiality in flight' },
        { label: 'Awaiting review', value: stats.awaitingReview, hint: 'Intake & applicability' },
        { label: 'Open obligations', value: stats.openObligations || 0, hint: 'Active implementation' },
        { label: 'Overdue obligations', value: stats.oblOverdue || 0, hint: 'Subset of open' },
        { label: 'Upcoming deadlines', value: stats.upcomingDeadlines, hint: 'Next 30 days (demo)' },
      ];

  const secondary = connected
    ? [
        { label: 'Unread notifications', value: tenantSummary?.unreadNotifications ?? 0 },
        { label: 'Open risks', value: tenantSummary?.risksOpen ?? 0 },
        { label: 'Controls tracked', value: tenantSummary?.controlsTracked ?? 0 },
        { label: 'Impacts in review', value: tenantSummary?.impactsInReview ?? 0 },
      ]
    : [
        { label: 'Impact assessments', value: stats.impactAssessments, hint: 'portfolio' },
        { label: 'Risks linked', value: stats.risksLinked },
        { label: 'Controls mapped', value: stats.controlsMapped },
        { label: 'Evidence items', value: stats.evidenceItems },
      ];

  const priorityActions = [];
  if (connected && pendingApprovals.length) {
    pendingApprovals.slice(0, 6).forEach((p) => {
      priorityActions.push({
        title: p.title || p.id,
        href: p.href || `#/assessment/${p.id}`,
        meta: `${p.kind || 'review'} · ${p.status || 'IN_REVIEW'}`,
        kind: 'approval',
      });
    });
  }
  if (connected && tenantSummary) {
    if ((tenantSummary.obligationsOverdue ?? 0) > 0) {
      priorityActions.push({
        title: `${tenantSummary.obligationsOverdue} overdue obligation(s)`,
        href: '#/obligations',
        meta: 'Obligation register',
        kind: 'obligation',
      });
    }
    if ((tenantSummary.actionsOverdue ?? 0) > 0) {
      priorityActions.push({
        title: `${tenantSummary.actionsOverdue} overdue remediation action(s)`,
        href: '#/issues',
        meta: 'Remediation queue',
        kind: 'action',
      });
    }
    if ((tenantSummary.actionsDueSoon ?? 0) > 0) {
      priorityActions.push({
        title: `${tenantSummary.actionsDueSoon} remediation action(s) due within 7 days`,
        href: '#/issues',
        meta: 'Remediation queue',
        kind: 'action',
      });
    }
  }
  materialOpen.slice(0, 4).forEach((c) => {
    priorityActions.push({
      title: c.title || c.id,
      href: `#/change/${c.id}`,
      meta: `Material · ${c.status || '—'}`,
      kind: 'change',
    });
  });
  if (!connected && stats.awaitingReview > 0) {
    priorityActions.push({
      title: 'Review regulatory intake queue',
      href: '#/intake',
      meta: `${stats.awaitingReview} awaiting review (demo)`,
      kind: 'intake',
    });
  }

  const timeline = feed.map((p) => ({
    date: p.publishedDate || p.retrievedAt || '—',
    title: p.title,
    regulator: p.regulator,
    href: `#/publication/${p.id}`,
    meta: connected ? p.display?.classification || 'Unassessed' : p.workflowStatus || p.priority,
  }));

  return {
    connected,
    connectedIntent: isConnectedModeIntent(s),
    operational: false,
    suppressDemo: false,
    dataAsOf: formatDate(dataAsOfIso),
    dataAsOfIso,
    headline,
    scenarioLabel: SCENARIOS.find((x) => x.id === s.scenarioId)?.label || s.scenarioId,
    kpis,
    secondary,
    feed,
    timeline,
    priorityActions,
    pendingApprovals,
    materialOpenCount: materialOpen.length,
    stats,
    tenantSummary,
    catalogueCount,
    calendar: cal,
    forgeniqRead: connected ? null : s.forgeniqRead,
    traceBlocks: connected ? [] : getDashboardTraceBlocks(),
    kpiReconciliation: buildKpiReconciliationEvidence({
      connected,
      stats,
      tenantSummary,
      catalogueCount,
      materialOpenCount: materialOpen.length,
      operational: false,
      suppressDemo: false,
    }),
    proposedWidgets: [
      { id: 'regulatory-exposure', label: 'Regulatory exposure index', reason: 'Aggregate exposure scoring is not computed on the operational dashboard.' },
      { id: 'change-trend-chart', label: 'Regulatory change trend (time series)', reason: 'No dedicated trend API; concepts may show counts derived from catalogue only.' },
      { id: 'executive-narrative', label: 'Executive FORGENIQ Read (connected)', reason: 'Unavailable in connected mode on the operational dashboard.' },
    ],
  };
}

/**
 * Operational `#/dashboard` model — Concept 1 presentation with tenant data only.
 * Never surfaces demonstration / scenario fixtures as live metrics.
 */
export function buildOperationalDashboardModel() {
  const m = buildDashboardExplorationModel();
  m.operational = true;
  if (m.connected) {
    m.suppressDemo = false;
    return m;
  }
  m.suppressDemo = true;
  m.headline = m.connectedIntent
    ? 'Sign in to view live data for your organisation'
    : 'Sign in to load your organisation metrics';
  m.catalogueCount = null;
  m.materialOpenCount = null;
  m.kpis = (m.kpis || []).map((k) => ({
    ...k,
    value: '—',
    unavailable: true,
    hint: 'Available when signed in',
  }));
  m.secondary = (m.secondary || []).map((k) => ({
    ...k,
    value: '—',
    unavailable: true,
  }));
  m.feed = [];
  m.timeline = [];
  m.priorityActions = [];
  m.pendingApprovals = [];
  m.tenantSummary = null;
  m.forgeniqRead = null;
  m.traceBlocks = [];
  m.calendar = buildConnectedCalendarModel(getState(), m.connected) || {
    available: false,
    reason: 'Tenant calendar data loads after an authorised connected session.',
  };
  m.stats = {};
  return m;
}