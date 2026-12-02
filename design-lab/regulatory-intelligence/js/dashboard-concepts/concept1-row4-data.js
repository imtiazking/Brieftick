/**
 * Concept 1 row 4 intelligence panels — carousel slides from existing RI / GRC / horizon data.
 */
import { esc } from './data.js';
import {
  getState,
  getViewPublications,
  getViewChanges,
  scenarioFilter,
} from '../store.js';
import { getConnectedCatalogue } from '../platform/connected-catalogue.js';
import { DEMO_TODAY, daysBetween, slaStatus } from '../workflow-helpers.js';
import {
  renderConcept1HBoxChart,
  renderConcept1ToneHBoxChart,
  renderConcept1RankedList,
  renderConcept1RiskHeatmap,
  renderConcept1RiskSeverityDistribution,
  renderConcept1Unavailable,
  renderConcept1ZeroState,
} from './concept1-charts.js';
import {
  buildConnectedObligationStatusModel,
  connectedAttentionHotspotsWeighted,
  connectedComplianceDeadlineBuckets,
  consultationTrackerListRows,
  enrichWatchlistMatches,
  inherentRiskDistribution,
  jurisdictionPublicationCounts,
  materialOpenChanges,
  organisationScopeFootnote,
  regulatoryThemeCounts,
} from './concept1-connected-widgets.js';

function countBy(items, keyFn) {
  const map = new Map();
  for (const it of items) {
    const k = keyFn(it);
    if (!k) continue;
    map.set(k, (map.get(k) || 0) + 1);
  }
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

function demoFoot(m) {
  if (m.connected) return '';
  if (m.suppressDemo || m.operational) return 'Authorised tenant data required — demonstration fixtures hidden.';
  return 'Demonstration scenario data — labelled for layout review.';
}

function operationalUnavailableSlides(m, panelTitle) {
  if (m.connected || !(m.suppressDemo || m.operational)) return null;
  return [
    {
      id: 'tenant-data-required',
      title: panelTitle,
      sub: 'Authorised tenant data required',
      body: renderConcept1Unavailable({
        title: panelTitle,
        message:
          'Connect to staging with an authorised organisation session. Demonstration fixtures are not shown on the operational dashboard.',
        demo: false,
      }),
      demo: false,
    },
  ];
}

function normaliseTypeLabel(v) {
  return String(v || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ');
}

function isPublicationTypeStandIn(p, label) {
  const type = normaliseTypeLabel(p.publicationType || p.display?.publicationType);
  const candidate = normaliseTypeLabel(label);
  if (!type || !candidate) return false;
  return type === candidate || candidate.startsWith(type) || type.startsWith(candidate);
}

function extractRegulatoryThemes(p) {
  const direct = p.regulatoryThemes || p.metadata?.regulatoryThemes || p.display?.regulatoryThemes;
  if (Array.isArray(direct)) {
    return direct.map((t) => String(t).trim()).filter(Boolean);
  }
  const topic = String(p.topic || p.display?.topic || '').trim();
  if (!topic || topic === '—' || /^unavailable$/i.test(topic)) return [];
  if (isPublicationTypeStandIn(p, topic)) return [];
  if (topic.length > 72) return [];
  return [topic];
}

function horizonTopics(publications, { connected = false } = {}) {
  const counts = new Map();
  let classified = 0;
  for (const p of publications) {
    const themes = extractRegulatoryThemes(p);
    if (!themes.length) continue;
    classified += 1;
    for (const label of themes) {
      counts.set(label, (counts.get(label) || 0) + 1);
    }
  }
  if (connected && classified === 0) return [];
  if (!connected) {
    for (const p of publications) {
      const fallback = String(p.topic || '').trim();
      if (fallback && !isPublicationTypeStandIn(p, fallback) && fallback.length <= 72) {
        counts.set(fallback, (counts.get(fallback) || 0) + 1);
      }
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([label, value]) => ({ label, value }));
}

function attentionHotspots(pubs) {
  const scored = new Map();
  for (const p of pubs) {
    const key = p.regulator || p.topic || 'Unspecified';
    let weight = 0;
    if (p.priority === 'High') weight += 2;
    if (p.triageStatus === 'New') weight += 1;
    if (p.workflowStatus && /review|assessment|impact/i.test(p.workflowStatus)) weight += 1;
    if (p.consultationDeadline && daysBetween(DEMO_TODAY, p.consultationDeadline) >= 0 && daysBetween(DEMO_TODAY, p.consultationDeadline) <= 90) {
      weight += 1;
    }
    if (!weight) continue;
    scored.set(key, (scored.get(key) || 0) + weight);
  }
  return [...scored.entries()]
    .map(([label, value]) => ({ label, value, tone: value >= 4 ? 'red' : value >= 2 ? 'amber' : 'emerald' }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
}

function connectedDeadlineBuckets(todayIso) {
  const cat = getConnectedCatalogue(getState());
  const items = [
    ...(cat.obligations || []).map((o) => ({ due: o.due_date || o.dueDate || o.effectiveDate })),
    ...(cat.actions || []).map((a) => ({ due: a.dueDate || a.due_date })),
    ...(cat.impactAssessments || []).map((a) => ({ due: a.dueDate || a.due_date })),
  ];
  return deadlineBucketsFromItems(items, todayIso);
}

function deadlineBucketsFromItems(items, todayIso) {
  const buckets = { Overdue: 0, 'Next 7 days': 0, 'Next 30 days': 0, 'Next 90 days': 0 };
  for (const { due } of items) {
    if (!due) continue;
    const days = daysBetween(todayIso, due);
    if (days < 0) buckets.Overdue += 1;
    else if (days <= 7) buckets['Next 7 days'] += 1;
    else if (days <= 30) buckets['Next 30 days'] += 1;
    else if (days <= 90) buckets['Next 90 days'] += 1;
  }
  return [
    { label: 'Overdue', value: buckets.Overdue, tone: buckets.Overdue ? 'red' : 'emerald' },
    { label: 'Next 7 days', value: buckets['Next 7 days'], tone: buckets['Next 7 days'] ? 'orange' : 'neutral' },
    { label: 'Next 30 days', value: buckets['Next 30 days'], tone: 'amber' },
    { label: 'Next 90 days', value: buckets['Next 90 days'], tone: 'emerald' },
  ];
}

function deadlineBuckets(st, todayIso) {
  const items = [
    ...scenarioFilter(st.obligations || []).map((o) => ({ due: o.effectiveDate })),
    ...scenarioFilter(st.actions || []).map((a) => ({ due: a.dueDate })),
    ...scenarioFilter(st.assessments || []).map((a) => ({ due: a.dueDate })),
  ];
  return deadlineBucketsFromItems(items, todayIso);
}

function severityTone(label) {
  const s = String(label).toLowerCase();
  if (s.includes('critical') || s.includes('high')) return 'red';
  if (s.includes('medium')) return 'amber';
  if (s.includes('low')) return 'emerald';
  return 'neutral';
}

function buildRiskHeatmapCells(risks) {
  const grid = Array.from({ length: 5 }, () => [0, 0, 0, 0, 0]);
  const mapLevel = (v) => {
    const s = String(v || '').toLowerCase();
    if (s.includes('critical') || s === '5') return 5;
    if (s.includes('high') || s === '4') return 4;
    if (s.includes('medium') || s === '3') return 3;
    if (s.includes('low') || s === '2') return 2;
    if (s === '1') return 1;
    return 0;
  };
  let plotted = 0;
  for (const r of risks) {
    const li = Number(r.likelihood);
    const im = Number(r.impact);
    if (Number.isFinite(li) && Number.isFinite(im) && li >= 1 && li <= 5 && im >= 1 && im <= 5) {
      grid[li - 1][im - 1] += 1;
      plotted += 1;
      continue;
    }
  }
  return { grid, plotted };
}

export function buildHotspotsCarouselSlides(m) {
  const blocked = operationalUnavailableSlides(m, 'Regulatory Hotspots');
  if (blocked) return blocked;
  const st = getState();
  const pubs = getViewPublications();
  const today = m.dataAsOfIso || DEMO_TODAY;
  const cat = getConnectedCatalogue(st);
  const hotspotPack = m.connected
    ? connectedAttentionHotspotsWeighted(cat, pubs, getViewChanges())
    : { rows: attentionHotspots(pubs), watchlistDistinct: 0, totalWeight: 0 };
  const hotspots = hotspotPack.rows;
  const implModel = m.connected ? buildConnectedObligationStatusModel(m) : null;
  const obls = m.connected ? cat.obligations || [] : scenarioFilter(st.obligations || []);
  const oblStatus =
    implModel?.zero === false
      ? countBy(obls, (o) => o.statusCode || o.status || 'Unknown')
      : !m.connected && obls.length
        ? countBy(obls, (o) => o.status || 'Unknown')
        : null;
  const deadlinePack = m.connected ? connectedComplianceDeadlineBuckets(today) : null;
  const deadlines = m.connected ? deadlinePack?.buckets : deadlineBuckets(st, today);
  const actionsDueSoon = m.tenantSummary?.actionsDueSoon ?? 0;
  const changes = getViewChanges();
  const material = (m.connected ? materialOpenChanges(changes) : changes.filter(
      (c) => c.materiality === 'High' && c.status !== 'Complete',
    )
  ).map((c) => ({
    label: c.title || c.id,
    value: 1,
    href: `#/change/${c.id}`,
    tone: 'red',
  }));
  const materialRanked = material.length
    ? material.slice(0, 8)
    : [];

  return [
    {
      id: 'regulatory-hotspots',
      title: 'Regulatory hotspots',
      sub: 'Attention weights (not raw match counts)',
      body:
        hotspots.length > 0
          ? renderConcept1RankedList(
              hotspots.map((h) => ({ ...h, tone: h.tone })),
              {
                ariaLabel: 'Regulatory hotspots',
                footnote: m.connected
                  ? `Values are attention weights (+2 watchlist/material change, +1 high-priority publication). Distinct watchlist matches: ${hotspotPack.watchlistDistinct}. ${organisationScopeFootnote(st)}`
                  : demoFoot(m),
              },
            )
          : m.connected
            ? renderConcept1ZeroState({
                title: 'Regulatory hotspots',
                message:
                  'No scored hotspot signals from watchlist matches, high-materiality open changes, or high-priority catalogue rows for this tenant.',
                rows: [
                  { label: 'Watchlist matches', value: (cat.watchlistMatches || []).length },
                  { label: 'Open material changes', value: materialOpenChanges(changes).length },
                  { label: 'Operational changes', value: changes.length },
                ],
                footnote: 'Signals use existing watchlist, change, and publication APIs only.',
              })
            : renderConcept1Unavailable({
                title: 'Regulatory hotspots',
                message: 'No high-attention catalogue signals in the current view (distinct from zero catalogue records).',
                demo: !m.connected,
              }),
    },
    {
      id: 'obligation-implementation',
      title: 'Regulatory implementation progress',
      sub: 'Obligation status distribution',
      body:
        oblStatus && oblStatus.length
          ? renderConcept1ToneHBoxChart(
              oblStatus.map((r) => ({ ...r, tone: severityTone(r.label) })),
              {
                ariaLabel: 'Obligation implementation progress',
                footnote: m.connected
                  ? `Status/statusCode from tenant-work obligations. ${organisationScopeFootnote(st)}`
                  : demoFoot(m),
              },
            )
          : m.connected
            ? renderConcept1ZeroState({
                title: 'Regulatory implementation progress',
                message: '0 operational obligations — no lifecycle status distribution to chart.',
                rows: [{ label: 'Operational obligations', value: implModel?.count ?? 0 }],
                footnote: `From GET /api/ri-lab/tenant-work. ${organisationScopeFootnote(st)}`,
              })
            : renderConcept1Unavailable({
                title: 'Regulatory implementation progress',
                message: 'Obligation register rows are not loaded on the connected dashboard preview.',
                demo: false,
              }),
    },
    {
      id: 'compliance-deadlines',
      title: 'Compliance deadlines',
      sub: 'Obligations, actions and assessments by due window',
      body: deadlines
        ? renderConcept1ToneHBoxChart(deadlines, {
            ariaLabel: 'Compliance deadlines',
            footnote: m.connected
              ? `Obligations, remediation actions and impact assessments in due windows (${deadlinePack?.source || 'registers'}). Next 7 days includes dashboard summary remediation actionsDueSoon (${deadlinePack?.actionsDueSoon ?? actionsDueSoon}) aligned with Priority Actions. ${organisationScopeFootnote(st)}`
              : demoFoot(m),
          })
        : m.connected
          ? renderConcept1ZeroState({
              title: 'Compliance deadlines',
              message:
                actionsDueSoon > 0
                  ? `${actionsDueSoon} remediation action(s) due within 7 days on dashboard summary, but no action due dates fall in compliance window buckets (check action dueDate on register or calendar hydration).`
                  : 'No dated obligations, actions or impact assessments in the 90-day compliance windows.',
              rows: [
                { label: 'Dashboard actionsDueSoon (7d)', value: actionsDueSoon },
                { label: 'Calendar obligation/action events', value: deadlinePack?.eventCount ?? 0 },
              ],
              footnote: `GET /api/ri-lab/calendar (bootstrap) + tenant registers. ${organisationScopeFootnote(st)}`,
            })
          : renderConcept1Unavailable({
              title: 'Compliance deadlines',
              message: 'No dated obligations, actions or assessments in the connected tenant registers.',
              demo: !m.connected,
            }),
    },
    {
      id: 'material-changes',
      title: 'Material regulatory changes',
      sub: 'High materiality changes requiring assessment or action',
      body:
        materialRanked.length > 0
          ? renderConcept1RankedList(materialRanked, {
              ariaLabel: 'Material regulatory changes',
              footnote: m.connected ? 'From connected changes register materiality field.' : demoFoot(m),
            })
          : m.connected
            ? renderConcept1ZeroState({
                title: 'Material regulatory changes',
                message: '0 open high- or critical-materiality regulatory changes in tenant-work (operational scope).',
                rows: [
                  { label: 'All changes (operational)', value: changes.length },
                  {
                    label: 'High/Critical materiality (any status)',
                    value: changes.filter((c) => /^(high|critical)/i.test(String(c.materiality || ''))).length,
                  },
                ],
                footnote: 'From GET /api/ri-lab/tenant-work changes[].',
              })
            : renderConcept1Unavailable({
                title: 'Material regulatory changes',
                message: 'No open high-materiality changes in the current tenant view.',
                demo: !m.connected,
              }),
    },
  ];
}

export function buildRiskMatrixCarouselSlides(m) {
  const blocked = operationalUnavailableSlides(m, 'Risk Matrix');
  if (blocked) return blocked;
  const st = getState();
  const cat = getConnectedCatalogue(st);
  const risks = m.connected ? (cat.risks || []).filter((r) => r._connected !== false) : scenarioFilter(st.risks || []);
  const controls = m.connected ? cat.controls || [] : scenarioFilter(st.controls || []);
  const findings = m.connected ? cat.findings || [] : scenarioFilter(st.assuranceFindings || st.findings || []);
  const assurance = m.connected ? cat.assuranceReviews || [] : scenarioFilter(st.assuranceReviews || []);
  const actions = m.connected ? cat.actions || [] : scenarioFilter(st.actions || []);
  const { grid, plotted } = buildRiskHeatmapCells(risks);

  const controlRows = controls.length
    ? countBy(controls, (c) => {
        const eff = String(c.effectiveness || c.testingStatus || 'Unassessed').toLowerCase();
        if (eff.includes('effect') && !eff.includes('ineffect')) return 'Effective';
        if (eff.includes('ineffect') || eff.includes('fail')) return 'Ineffective';
        return 'Unassessed';
      }).map((r) => ({
        ...r,
        tone: r.label === 'Effective' ? 'emerald' : r.label === 'Ineffective' ? 'red' : 'amber',
      }))
    : null;

  const assuranceRows = assurance.length
    ? countBy(assurance, (a) => a.outcome || a.status || 'Pending').map((r) => ({
        ...r,
        tone: String(r.label).toLowerCase().includes('fail') ? 'red' : String(r.label).toLowerCase().includes('pass') ? 'emerald' : 'amber',
      }))
    : findings.length
      ? [{ label: 'Open findings', value: findings.filter((f) => f.status !== 'Closed').length, tone: 'orange' }]
      : null;

  const remediationRows = actions.length
    ? [
        {
          label: 'Overdue',
          value: actions.filter((a) => a.status === 'Overdue' || slaStatus(a.dueDate, a.status === 'Complete') === 'Overdue').length,
          tone: 'red',
        },
        {
          label: 'In progress',
          value: actions.filter((a) => /progress|assigned/i.test(a.status || '')).length,
          tone: 'amber',
        },
        { label: 'Open', value: actions.filter((a) => a.status === 'Open').length, tone: 'orange' },
        { label: 'Complete', value: actions.filter((a) => a.status === 'Complete').length, tone: 'emerald' },
      ]
    : null;

  const severityRows = inherentRiskDistribution(risks);
  const matrixAvailable = plotted > 0;
  const severityFallback = !matrixAvailable && risks.length > 0 && m.connected;

  return [
    {
      id: 'risk-heatmap',
      title: matrixAvailable ? 'Risk heatmap' : severityFallback ? 'Risk severity distribution' : 'Risk heatmap',
      sub: matrixAvailable
        ? 'Likelihood × impact (5×5) where rated'
        : severityFallback
          ? 'Severity labels only — not a 5×5 matrix'
          : 'Likelihood × impact (5×5) where rated',
      body:
        matrixAvailable
          ? renderConcept1RiskHeatmap(grid, {
              ariaLabel: 'Risk heatmap',
              footnote: m.connected
                ? `Plotted from likelihood and impact fields on loaded risk rows. ${organisationScopeFootnote(st)}`
                : demoFoot(m),
            })
          : severityFallback
            ? renderConcept1RiskSeverityDistribution(severityRows, {
                footnote: `GET /api/ri-lab/tenant-governance · ${organisationScopeFootnote(st)}`,
              })
            : m.connected && risks.length === 0
              ? renderConcept1ZeroState({
                  title: 'Risk heatmap',
                  message: '0 risks in operational governance register for this organisation.',
                  rows: [{ label: 'Risks', value: cat.tenantGovernanceCounts?.risks ?? 0 }],
                  footnote: organisationScopeFootnote(st),
                })
              : renderConcept1Unavailable({
                  title: 'Risk heatmap',
                  message:
                    risks.length > 0
                      ? 'Risk register rows lack numeric likelihood and impact ratings — severity labels alone cannot populate a 5×5 matrix on this surface.'
                      : m.connected
                        ? 'Risk register detail not loaded for heatmap plotting.'
                        : 'No scenario risks in the active demonstration portfolio.',
                  demo: !m.connected,
                }),
    },
    {
      id: 'control-effectiveness',
      title: 'Control effectiveness',
      sub: 'Effective, ineffective and unassessed controls',
      body: controlRows
        ? renderConcept1ToneHBoxChart(controlRows, { ariaLabel: 'Control effectiveness', footnote: m.connected ? 'Connected controls register.' : demoFoot(m) })
        : renderConcept1Unavailable({
            title: 'Control effectiveness',
            message: 'Control effectiveness breakdown requires loaded control register rows.',
            demo: !m.connected,
          }),
    },
    {
      id: 'assurance-gaps',
      title: 'Assurance gaps',
      sub: 'Outstanding assessments and failed tests',
      body: assuranceRows
        ? renderConcept1ToneHBoxChart(assuranceRows, {
            ariaLabel: 'Assurance gaps',
            footnote: m.connected ? 'From assurance reviews and findings where loaded.' : demoFoot(m),
          })
        : renderConcept1Unavailable({
            title: 'Assurance gaps',
            message: 'Assurance outcome detail is not on the dashboard summary for this tenant.',
            demo: !m.connected,
          }),
    },
    {
      id: 'remediation-progress',
      title: 'Remediation progress',
      sub: 'Remediation and action status',
      body: remediationRows
        ? renderConcept1ToneHBoxChart(remediationRows, { ariaLabel: 'Remediation progress', footnote: demoFoot(m) })
        : renderConcept1Unavailable({
            title: 'Remediation progress',
            message: m.connected
              ? 'Remediation actions are not loaded in the dashboard preview model.'
              : 'No remediation actions in the scenario portfolio.',
            demo: !m.connected,
          }),
    },
  ];
}

export function buildEmergingCarouselSlides(m) {
  const blocked = operationalUnavailableSlides(m, 'Emerging Themes');
  if (blocked) return blocked;
  const st = getState();
  const cat = getConnectedCatalogue(st);
  const pubs = getViewPublications();
  const topics = (m.connected ? regulatoryThemeCounts(pubs, { connected: true }) : horizonTopics(pubs, { connected: false })).map(
    (t) => ({
      ...t,
      tone: t.value >= 5 ? 'amber' : 'emerald',
    }),
  );
  const consultPack = m.connected
    ? consultationTrackerListRows(cat.consultations || [], m.dataAsOfIso || DEMO_TODAY)
    : { list: [], total: 0, withClosing: 0 };
  const consultRows = consultPack.list.filter((r) => r.hasClosing).slice(0, 8);
  const jurisdictions = (m.connected ? jurisdictionPublicationCounts(pubs) : countBy(pubs, (p) => p.jurisdiction || p.regulator || 'Unspecified')).map(
    (r, i) => ({
      ...r,
      tone: i === 0 ? 'emerald' : i === 1 ? 'amber' : 'neutral',
    }),
  );
  const enrichedMatches = m.connected ? enrichWatchlistMatches(cat.watchlistMatches || [], pubs) : [];

  return [
    {
      id: 'emerging-themes',
      title: 'Emerging regulatory themes',
      sub: 'Evidence-backed regulatory theme classifications',
      body:
        topics.length > 0
          ? renderConcept1RankedList(topics, {
              ariaLabel: 'Emerging regulatory themes',
              footnote: m.connected
                ? 'Counts from regulatory theme metadata only — publication types are excluded.'
                : demoFoot(m),
            })
          : m.connected
            ? renderConcept1ZeroState({
                title: 'Emerging regulatory themes',
                message:
                  'No regulatory theme metadata on catalogue rows — consultation date copy and publication types are excluded.',
                rows: [{ label: 'Catalogue publications in view', value: pubs.length }],
                footnote: `Connected mode: regulatoryThemes metadata only (consultation dates and topic fallbacks excluded). ${organisationScopeFootnote(st)}`,
              })
            : renderConcept1Unavailable({
                title: 'Emerging regulatory themes',
                message: 'No topic metadata on catalogue publications in this view.',
                demo: !m.connected,
              }),
    },
    {
      id: 'watchlist-intel',
      title: 'Watchlist intelligence',
      sub: 'Developments matching customer watchlists',
      body: (() => {
        if (enrichedMatches.length) {
          return renderConcept1RankedList(
            enrichedMatches.slice(0, 8).map((x) => ({
              label: x.label,
              value: 1,
              href: x.href,
              tone: 'amber',
            })),
            {
              ariaLabel: 'Watchlist intelligence',
              footnote: `Distinct watchlist matches: ${enrichedMatches.length}. Labels from publication catalogue + match_reason. ${organisationScopeFootnote(st)}`,
            },
          );
        }
        return m.connected
          ? renderConcept1ZeroState({
              title: 'Watchlist intelligence',
              message: '0 watchlist matches returned for this organisation.',
              rows: [{ label: 'Watchlist matches', value: 0 }],
              footnote: 'GET /api/ri-lab/watchlists/matches',
            })
          : renderConcept1Unavailable({
              title: 'Watchlist intelligence',
              message: 'Watchlist match history loads on #/horizon/watchlists in connected mode.',
              demo: !m.connected,
            });
      })(),
    },
    {
      id: 'regulatory-consultations',
      title: 'Regulatory consultations',
      sub: 'Active consultations and response deadlines',
      body:
        m.connected && consultPack.total > 0 && consultRows.length > 0
          ? renderConcept1RankedList(
              consultRows.map((r) => ({ ...r, value: r.value ?? 0 })),
              {
                ariaLabel: 'Regulatory consultations',
                footnote: `GET /api/ri-lab/consultations — ${consultPack.withClosing} of ${consultPack.total} with regulatory closing dates. ${organisationScopeFootnote(st)}`,
              },
            )
          : m.connected
            ? renderConcept1ZeroState({
                title: 'Regulatory consultations',
                message:
                  consultPack.total === 0
                    ? '0 consultation publications in Consultation Tracker for this organisation.'
                    : `${consultPack.total} consultation publication(s) in tracker; 0 with confirmed regulatory closing dates (distinct from catalogue consultationDeadline snippets in themes metadata).`,
                rows: [
                  { label: 'Consultations (tracker inventory)', value: consultPack.total },
                  { label: 'With closing date', value: consultPack.withClosing },
                ],
                footnote: `Same Consultation Tracker register as Consultation Deadlines slide. ${organisationScopeFootnote(st)}`,
              })
            : consultRows.length > 0
              ? renderConcept1RankedList(consultRows, { ariaLabel: 'Regulatory consultations', footnote: demoFoot(m) })
              : renderConcept1Unavailable({
                  title: 'Regulatory consultations',
                  message: 'No consultation deadlines on catalogue publications in the current scope.',
                  demo: !m.connected,
                }),
    },
    {
      id: 'regulatory-jurisdictions',
      title: 'Regulatory jurisdictions',
      sub: 'Counts by reference regulator jurisdiction (not hardcoded API UK)',
      body:
        jurisdictions.length > 0
          ? renderConcept1HBoxChart(jurisdictions, {
              ariaLabel: 'Regulatory jurisdictions',
              footnote: m.connected
                ? `Derived from designLabRegulatorId → reference-regulators snapshot; does not use flat jurisdiction: UK on every publication row. ${organisationScopeFootnote(st)}`
                : demoFoot(m),
            })
          : renderConcept1Unavailable({
              title: 'Regulatory jurisdictions',
              message: 'Jurisdiction labels are not populated on catalogue rows.',
              demo: !m.connected,
            }),
    },
  ];
}
