/**
 * Concept 1 carousel slide definitions — real catalogue/register data only.
 */
import { esc } from './data.js';
import { getViewPublications, getState, scenarioFilter, computeDashboardStats } from '../store.js';
import { getConnectedCatalogue } from '../platform/connected-catalogue.js';
import {
  concept1MonthlySeries,
  buildConcept1ObligationSegments,
  buildConcept1ExposureRows,
} from './concept1-metrics.js';
import {
  renderConcept1ComboChart,
  renderConcept1ObligationDoughnut,
  renderConcept1ExposureBars,
  renderConcept1HBoxChart,
  renderConcept1VBoxChart,
  renderConcept1LineSeries,
  renderConcept1Unavailable,
  renderConcept1ZeroState,
} from './concept1-charts.js';
import {
  buildConnectedObligationStatusModel,
  consultationDeadlineBuckets,
  consultationDeadlineBucketsFromTracker,
  evidenceCoverageRows,
  obligationControlCoverageRows,
  organisationScopeFootnote,
  policyStatusRows,
} from './concept1-connected-widgets.js';
import { buildKpiReconciliationEvidence } from './concept1-kpi-reconciliation.js';

function countBy(items, keyFn) {
  const map = new Map();
  for (const it of items) {
    const k = keyFn(it);
    if (!k) continue;
    map.set(k, (map.get(k) || 0) + 1);
  }
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
}

function monthBuckets(items, dateFn, monthCount = 6) {
  const anchor = new Date();
  anchor.setUTCDate(1);
  const months = [];
  for (let i = monthCount - 1; i >= 0; i -= 1) {
    const d = new Date(anchor);
    d.setUTCMonth(anchor.getUTCMonth() - i);
    const y = d.getUTCFullYear();
    const mo = d.getUTCMonth();
    months.push({
      label: d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }),
      y,
      mo,
      value: 0,
    });
  }
  for (const it of items) {
    const raw = dateFn(it);
    if (!raw) continue;
    const iso = String(raw).slice(0, 10);
    const [cy, cm] = iso.split('-').map(Number);
    const bucket = months.find((m) => m.y === cy && m.mo === cm - 1);
    if (bucket) bucket.value += 1;
  }
  return months.map(({ label, value }) => ({ label, value }));
}

function aggregateSeverity(items, field = 'severity') {
  const order = ['Critical', 'High', 'Medium', 'Low'];
  const rows = countBy(items, (r) => r[field] || r.inherentRisk || r.residualRisk || 'Unrated');
  rows.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));
  return rows;
}

function statusRows(items, field = 'status') {
  return countBy(items, (r) => r[field] || 'Unknown');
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

export function buildIntelCarouselSlides(m) {
  const blocked = operationalUnavailableSlides(m, 'Regulatory Intelligence');
  if (blocked) return blocked;
  const pubs = getViewPublications();
  const monthly = concept1MonthlySeries();
  const rec = m.kpiReconciliation || buildKpiReconciliationEvidence(m);
  const pubRec = rec.publications || {};
  const scopeNote = m.connected
    ? `Publications KPI ${pubRec.kpiValue} (full catalogue). Six-month bar sum ${pubRec.chartSixMonthBarSum}; missing publication_date on ${pubRec.publicationsWithoutPublishedDate} row(s); top-6 types sum ${pubRec.chartTop6TypeSum}.`
    : '';
  const trendFootnote = monthly.sparse
    ? m.connected
      ? `${scopeNote} Sparse timestamps in range — bars and line show zero counts from catalogue (not illustrative filler).`.trim()
      : demoFoot(m)
    : m.connected
      ? scopeNote || demoFoot(m)
      : demoFoot(m);

  const regulators = countBy(pubs, (p) => p.regulator || p.display?.regulator || p.metadata?.regulator);
  const types = countBy(pubs, (p) => p.publicationType || p.display?.documentType || p.metadata?.documentType || 'Unspecified');

  const stats = m.stats || computeDashboardStats();
  const st = getState();
  const cat = m.connected ? getConnectedCatalogue(getState()) : null;
  const scopeFn = () => organisationScopeFootnote(st);

  const consult = m.connected
    ? consultationDeadlineBucketsFromTracker(cat?.consultations || [], 12)
    : {
        months: monthBuckets(
          pubs.filter((p) => p.consultationDeadline || p.display?.consultationDeadlineStructured),
          (p) => p.consultationDeadline || p.display?.consultationDeadlineStructured,
        ),
        datedPublications: 0,
        source: 'catalogue',
      };
  const consultMonths = consult.months;
  const consultHasData = consultMonths.some((x) => x.value > 0);
  let obligationTrend = null;
  let obligationTrendGap = '';
  if (!m.connected) {
    const obls = scenarioFilter(st.obligations || []);
    obligationTrend = monthBuckets(obls, (o) => o.effectiveDate);
  } else {
    const obls = cat?.obligations || [];
    const pickDate = (o) => o.effectiveDate || o.dueDate || o.effective_date || o.due_date || null;
    const dated = obls.filter((o) => pickDate(o));
    if (dated.length) {
      obligationTrend = monthBuckets(dated, pickDate);
      const sparse = !obligationTrend.some((x) => x.value > 0);
      if (sparse) {
        obligationTrend = null;
        obligationTrendGap = `${dated.length} obligation(s) include date fields but none fall in the last six UTC months.`;
      }
    } else if (obls.length) {
      obligationTrendGap = `${obls.length} obligation(s) loaded — effective_date and due_date are unset on all rows.`;
    } else {
      const n = cat?.tenantWorkCounts?.obligations ?? 0;
      obligationTrendGap =
        n === 0
          ? '0 operational obligations for this organisation (verified obligation findings live in triage, not this register).'
          : 'No obligation rows in tenant-work catalogue.';
    }
  }

  const iaRows = m.connected
    ? [
        { label: 'Impacts in review', value: m.tenantSummary?.impactsInReview ?? 0 },
        { label: 'Pending approvals', value: m.tenantSummary?.pendingApprovals ?? 0 },
      ]
    : [
        { label: 'Draft', value: stats.iaDraft ?? 0 },
        { label: 'In review', value: stats.iaReview ?? 0 },
        { label: 'Awaiting approval', value: stats.iaApproval ?? 0 },
        { label: 'In flight', value: stats.impactAssessments ?? 0 },
      ];

  const slides = [
    {
      id: 'reg-change-trend',
      title: 'Regulatory change trend',
      sub: 'Six-month publication volume (bars) and regulatory change detections (line)',
      body: renderConcept1ComboChart(monthly, {
        barLegend: 'Publications (catalogue dates)',
        lineLegend: 'Regulatory changes detected',
        footnote: trendFootnote,
      }),
    },
    {
      id: 'pub-by-regulator',
      title: 'Publications by regulator',
      sub: 'Catalogue counts grouped by regulator field',
      body:
        regulators.length > 0
          ? renderConcept1HBoxChart(regulators, {
              ariaLabel: 'Publications by regulator',
              footnote: m.connected ? 'Staging catalogue regulators from tenant view.' : demoFoot(m),
            })
          : renderConcept1Unavailable({
              title: 'Publications by regulator',
              message: 'No regulator labels on publications in the current catalogue view.',
              demo: !m.connected,
            }),
    },
    {
      id: 'pub-by-type',
      title: 'Publications by type',
      sub: 'Catalogue counts grouped by publication type',
      body:
        types.length > 0
          ? renderConcept1ObligationDoughnut(
              types.slice(0, 6).map((r, i) => ({
                label: r.label,
                value: r.value,
                color: ['#10D99B', '#14B8A6', '#F5C451', '#FFBE45', '#94A3B8', '#EF6464'][i % 6],
              })),
              {
                footnote: m.connected
                  ? `Top publication types in catalogue (slice may sum below KPI total ${pubRec.kpiValue ?? m.catalogueCount ?? pubs.length}).`
                  : demoFoot(m),
              },
            )
          : renderConcept1Unavailable({
              title: 'Publications by type',
              message: 'Publication type is not populated on catalogue rows in this tenant view.',
              demo: !m.connected,
            }),
    },
    {
      id: 'obligation-trend',
      title: 'Obligation trend',
      sub: m.connected
        ? 'Scheduled effective and due dates by month (not historical creation volume)'
        : 'Effective dates by month (demonstration scenario only)',
      body: obligationTrend
        ? renderConcept1LineSeries(obligationTrend, {
            ariaLabel: 'Obligation effective dates by month',
            footnote: m.connected
              ? 'Aggregated from tenant-work obligation effectiveDate and dueDate (UTC month buckets, last six months).'
              : demoFoot(m),
          })
        : m.connected && (cat?.tenantWorkCounts?.obligations ?? 0) === 0 && !obligationTrend
          ? renderConcept1ZeroState({
              title: 'Obligation trend',
              message: obligationTrendGap,
              rows: [{ label: 'Operational obligations', value: 0 }],
              footnote: 'From GET /api/ri-lab/tenant-work (operational scope).',
            })
          : renderConcept1Unavailable({
              title: 'Obligation trend',
              message: m.connected
                ? obligationTrendGap ||
                  'Monthly obligation trend unavailable — obligation rows lack populated effective or due dates.'
                : 'Demonstration scenario only — connect for tenant obligation dates.',
              demo: false,
            }),
    },
    {
      id: 'consultation-deadlines',
      title: 'Consultation deadlines',
      sub: m.connected
        ? 'Regulatory close dates from Consultation Tracker (distinct publications)'
        : 'Structured consultation deadlines by month',
      body: consultHasData
        ? renderConcept1VBoxChart(consultMonths, {
            ariaLabel: 'Consultation deadlines by month',
            footnote: m.connected
              ? `GET /api/ri-lab/consultations — regulatory closing dates, deduplicated by publication. ${scopeFn()}`
              : demoFoot(m),
          })
        : m.connected && (consult.trackerTotal ?? 0) === 0
          ? renderConcept1ZeroState({
              title: 'Consultation deadlines',
              message:
                '0 consultation-type publications in Consultation Tracker for this organisation (not inferred from general catalogue rows).',
              rows: consultMonths,
              footnote: `GET /api/ri-lab/consultations · 12-month UTC window. ${scopeFn()}`,
            })
          : m.connected && !consultHasData
            ? renderConcept1ZeroState({
                title: 'Consultation deadlines',
                message: `${consult.withClosingDate ?? 0} consultation publication(s) carry closing dates; none fall in the last 12 UTC months.`,
                rows: [
                  { label: 'Consultations (tracker)', value: consult.trackerTotal ?? 0 },
                  { label: 'With closing date', value: consult.withClosingDate ?? 0 },
                ],
                footnote: `Consultation Tracker only — does not duplicate Regulatory Calendar buckets. ${scopeFn()}`,
              })
            : renderConcept1Unavailable({
                title: 'Consultation deadlines',
                message:
                  'No structured consultation deadlines in catalogue for the selected window (distinct from zero consultations).',
                demo: !m.connected,
              }),
    },
    {
      id: 'impact-assessments',
      title: 'Regulatory impact assessments',
      sub: 'Impact assessment workflow status',
      body: renderConcept1HBoxChart(iaRows, {
        ariaLabel: 'Impact assessment status',
        footnote: m.connected ? 'Counts from connected dashboard summary.' : demoFoot(m),
      }),
    },
  ];
  return slides;
}

export function buildGrcCarouselSlides(m) {
  const blocked = operationalUnavailableSlides(m, 'Risk, Controls and Assurance');
  if (blocked) return blocked;
  const obligModel = buildConnectedObligationStatusModel(m);
  const obligSegments = m.connected ? obligModel.segments : buildConcept1ObligationSegments(m);
  const obligFootnote = m.connected
    ? obligModel.zero
      ? 'Operational obligation register empty — see zero state.'
      : `Lifecycle status/statusCode from tenant-work obligations (${obligModel.count} rows). ${organisationScopeFootnote(getState())}`
    : demoFoot(m);

  const st = getState();
  const cat = getConnectedCatalogue(st);
  const risks = m.connected ? (cat.risks || []).filter((r) => r._connected !== false) : scenarioFilter(st.risks || []);
  const controls = m.connected ? (cat.controls || []) : scenarioFilter(st.controls || []);
  const findings = m.connected ? (cat.findings || []) : scenarioFilter(st.assuranceFindings || st.findings || []);
  const assurance = m.connected ? (cat.assuranceReviews || []) : scenarioFilter(st.assuranceReviews || []);
  const actions = m.connected ? cat.actions || [] : scenarioFilter(st.actions || []);

  const slides = [
    {
      id: 'obligation-status',
      title: 'Obligation status',
      sub: m.connected ? 'Operational obligation lifecycle statuses' : 'Portfolio distribution · centre total',
      body:
        m.connected && obligModel.zero
          ? renderConcept1ZeroState({
              title: 'Obligation status',
              message: '0 operational obligations — doughnut requires obligation lifecycle rows (not findings, impacts or approvals).',
              rows: [{ label: 'Operational obligations', value: 0 }],
              footnote: obligFootnote,
            })
          : renderConcept1ObligationDoughnut(obligSegments, { footnote: obligFootnote }),
    },
    {
      id: 'risk-distribution',
      title: 'Risk distribution',
      sub: 'Severity breakdown from register rows',
      body:
        risks.length > 0
          ? renderConcept1HBoxChart(aggregateSeverity(risks), {
              ariaLabel: 'Risk severity distribution',
              footnote: m.connected ? 'Connected risks register.' : demoFoot(m),
            })
          : renderConcept1Unavailable({
              title: 'Risk distribution',
              message: m.connected
                ? 'Risks summary count is available but severity breakdown requires loaded register rows.'
                : 'No scenario risks in the active demonstration portfolio.',
              demo: !m.connected,
            }),
    },
    {
      id: 'control-effectiveness',
      title: 'Control effectiveness',
      sub: 'Assessment results from control register',
      body:
        controls.length > 0
          ? renderConcept1HBoxChart(countBy(controls, (c) => c.effectiveness || c.testingStatus || 'Unrated'), {
              ariaLabel: 'Control effectiveness',
              footnote: m.connected ? 'Connected controls register.' : demoFoot(m),
            })
          : renderConcept1Unavailable({
              title: 'Control effectiveness',
              message: 'Control effectiveness breakdown not available — only aggregate controls count on connected dashboard.',
              demo: !m.connected,
            }),
    },
    {
      id: 'assurance-results',
      title: 'Assurance results',
      sub: 'Passed, failed and pending assurance reviews',
      body:
        assurance.length > 0
          ? renderConcept1HBoxChart(statusRows(assurance, 'outcome'), {
              ariaLabel: 'Assurance results',
              footnote: m.connected ? 'Connected assurance reviews.' : demoFoot(m),
            })
          : m.connected
            ? renderConcept1ZeroState({
                title: 'Assurance results',
                message:
                  (cat?.tenantGovernanceCounts?.assuranceReviews ?? 0) === 0
                    ? '0 assurance reviews in tenant governance register (operational scope).'
                    : 'Assurance reviews exist but were not hydrated on dashboard bootstrap.',
                rows: [
                  {
                    label: 'Assurance reviews',
                    value: cat?.tenantGovernanceCounts?.assuranceReviews ?? 0,
                  },
                  { label: 'Findings', value: cat?.tenantGovernanceCounts?.findings ?? 0 },
                ],
                footnote: 'From GET /api/ri-lab/tenant-governance.',
              })
            : renderConcept1Unavailable({
                title: 'Assurance results',
                message: 'Assurance outcome distribution is not exposed on the dashboard API for this tenant.',
                demo: !m.connected,
              }),
    },
    {
      id: 'remediation-status',
      title: 'Remediation status',
      sub: 'Remediation and action status distribution',
      body:
        actions.length > 0
          ? renderConcept1HBoxChart(statusRows(actions), {
              ariaLabel: 'Remediation status',
              footnote: demoFoot(m),
            })
          : renderConcept1Unavailable({
              title: 'Remediation status',
              message: m.connected
                ? 'Remediation actions are not loaded in the dashboard preview model for connected mode.'
                : 'No open remediation actions in the scenario portfolio.',
              demo: !m.connected,
            }),
    },
    {
      id: 'findings-triage',
      title: 'Findings & triage',
      sub: 'Review status distribution',
      body:
        findings.length > 0
          ? renderConcept1HBoxChart(statusRows(findings), {
              ariaLabel: 'Findings and triage status',
              footnote: m.connected ? 'Connected findings register.' : demoFoot(m),
            })
          : m.connected
            ? renderConcept1HBoxChart(
                [
                  { label: 'Open findings', value: m.tenantSummary?.findingsOpen ?? 0 },
                  { label: 'Not triaged (catalogue)', value: m.stats?.notTriaged ?? 0 },
                  { label: 'Triage persisted', value: m.stats?.triagePersisted ?? 0 },
                ],
                { ariaLabel: 'Findings and triage summary counts', footnote: 'Summary counts only — no findings status breakdown loaded.' },
              )
            : renderConcept1Unavailable({
                title: 'Findings & triage',
                message: 'No findings register rows in the demonstration scenario.',
                demo: true,
              }),
    },
  ];
  return slides;
}

export function buildCoverageCarouselSlides(m) {
  const blocked = operationalUnavailableSlides(m, 'Coverage and Traceability');
  if (blocked) return blocked;
  const exposureRows = buildConcept1ExposureRows(m);
  const exposureNote = m.connected
    ? `Operational register indicators only (no composite exposure index on API). ${organisationScopeFootnote(getState())}`
    : 'Demonstration register linkage counts — not a composite exposure score.';

  const st = getState();
  const cat = getConnectedCatalogue(st);
  const obls = m.connected ? cat.obligations || [] : scenarioFilter(st.obligations || []);
  const risks = m.connected ? (getConnectedCatalogue(st).risks || []) : scenarioFilter(st.risks || []);
  const controls = m.connected ? (getConnectedCatalogue(st).controls || []) : scenarioFilter(st.controls || []);
  const evidence = m.connected ? cat.evidence || [] : scenarioFilter(st.evidence || []);
  const policies = m.connected ? cat.policies || [] : scenarioFilter(st.policies || []);

  const riskControl = risks.length
    ? [
        { label: 'Linked to controls', value: risks.filter((r) => (r.controlIds || []).length > 0).length },
        { label: 'Without control mapping', value: risks.filter((r) => !(r.controlIds || []).length).length },
      ]
    : null;
  const oblCov = obligationControlCoverageRows(obls, controls, risks, cat?.tenantWorkCounts || {});
  const oblControl =
    m.connected && oblCov.noObligationsToAssess
      ? null
      : oblCov.hasValidDenominator || oblCov.hasMappingSignal
        ? oblCov.rows
        : null;
  const assuranceCov = controls.length
    ? [
        { label: 'Testing due / in progress', value: controls.filter((c) => c.testingStatus && c.testingStatus !== 'Effective').length },
        { label: 'Effective', value: controls.filter((c) => c.testingStatus === 'Effective').length },
      ]
    : null;
  const evidenceCov =
    m.connected || evidence.length || obls.length
      ? evidenceCoverageRows(cat, obls)
      : obls.length
        ? {
            rows: [
              { label: 'Obligations with evidence', value: obls.filter((o) => (o.evidenceIds || []).length > 0).length },
              { label: 'Without evidence', value: obls.filter((o) => !(o.evidenceIds || []).length).length },
            ],
            inventoryOnly: false,
          }
        : null;
  const policyReview = policies.length ? policyStatusRows(policies) : [];

  const slides = [
    {
      id: 'regulatory-exposure',
      title: 'Regulatory exposure',
      sub: 'Operational register indicators (not a composite index)',
      body: renderConcept1ExposureBars(exposureRows, { footnote: exposureNote }),
    },
    {
      id: 'obligation-control-coverage',
      title: 'Obligation-to-control coverage',
      sub: 'Mapping coverage from obligation register',
      body: oblControl
        ? renderConcept1HBoxChart(oblControl, {
            ariaLabel: 'Obligation to control coverage',
            footnote: m.connected
              ? `Percentages use operational obligations as denominator. ${organisationScopeFootnote(st)}`
              : demoFoot(m),
          })
        : m.connected && oblCov.noObligationsToAssess
          ? renderConcept1ZeroState({
              title: 'Obligation-to-control coverage',
              message: 'No obligations to assess.',
              rows: oblCov.rows.filter((r) => !String(r.label).includes('%')),
              footnote: `Mapping via control.obligationIds and risk.obligationIds. ${organisationScopeFootnote(st)}`,
            })
        : m.connected
          ? renderConcept1ZeroState({
              title: 'Obligation-to-control coverage',
              message:
                'No operational obligations; control/risk obligationIds may still reference UAT rows outside operational scope.',
              rows: oblCov.rows,
              footnote: `Linkage from control.obligationIds and risk.obligationIds. ${organisationScopeFootnote(st)}`,
            })
          : renderConcept1Unavailable({
              title: 'Obligation-to-control coverage',
              message: 'Connected tenant does not load obligation mapping rows on this dashboard preview.',
              demo: !m.connected,
            }),
    },
    {
      id: 'risk-control-coverage',
      title: 'Risk-to-control coverage',
      sub: 'Risks linked to control register',
      body: riskControl
        ? renderConcept1HBoxChart(riskControl, { ariaLabel: 'Risk to control coverage', footnote: demoFoot(m) })
        : renderConcept1Unavailable({
            title: 'Risk-to-control coverage',
            message: 'Risk-to-control linkage not available without loaded risk register rows.',
            demo: !m.connected,
          }),
    },
    {
      id: 'assurance-coverage',
      title: 'Assurance coverage',
      sub: 'Control testing and assurance posture',
      body: assuranceCov
        ? renderConcept1HBoxChart(assuranceCov, { ariaLabel: 'Assurance coverage', footnote: demoFoot(m) })
        : renderConcept1Unavailable({
            title: 'Assurance coverage',
            message: 'Assurance coverage requires controls register detail not loaded for connected preview.',
            demo: !m.connected,
          }),
    },
    {
      id: 'evidence-coverage',
      title: 'Evidence coverage',
      sub: 'Obligations supported by evidence artefacts',
      body: evidenceCov
        ? evidenceCov.inventoryOnly && m.connected
          ? renderConcept1ZeroState({
              title: 'Evidence coverage',
              message: `${evidenceCov.evidenceInventory} evidence artefact(s) in register — obligation evidence linkage requires operational obligations (0 loaded).`,
              rows: evidenceCov.rows,
              footnote: `Inventory is not obligation coverage. ${organisationScopeFootnote(st)}`,
            })
          : renderConcept1HBoxChart(evidenceCov.rows, {
              ariaLabel: evidenceCov.inventoryOnly ? 'Evidence register inventory' : 'Evidence and obligation linkage',
              footnote: m.connected
                ? evidenceCov.inventoryOnly
                  ? organisationScopeFootnote(st)
                  : `Direct obligation evidence counts use obligation list evidenceIds when present. ${organisationScopeFootnote(st)}`
                : demoFoot(m),
            })
        : m.connected
          ? renderConcept1ZeroState({
              title: 'Evidence coverage',
              message: '0 evidence artefacts in tenant governance register for operational dashboard scope.',
              rows: evidenceCoverageRows(cat, obls).rows,
              footnote: `GET /api/ri-lab/tenant-governance. ${organisationScopeFootnote(st)}`,
            })
          : renderConcept1Unavailable({
              title: 'Evidence coverage',
              message: 'Evidence linkage not available on the connected dashboard summary.',
              demo: !m.connected,
            }),
    },
    {
      id: 'policy-review-status',
      title: 'Policy review status',
      sub: 'Policy register review states',
      body:
        policyReview.length > 0
          ? renderConcept1HBoxChart(policyReview, { ariaLabel: 'Policy review status', footnote: demoFoot(m) })
          : m.connected
            ? renderConcept1ZeroState({
                title: 'Policy review status',
                message:
                  (cat?.tenantGovernanceCounts?.policies ?? 0) === 0
                    ? '0 policies in tenant governance register.'
                    : 'Policies are loaded but status fields are empty.',
                rows: [{ label: 'Policies', value: cat?.tenantGovernanceCounts?.policies ?? 0 }],
                footnote: 'From GET /api/ri-lab/tenant-governance policies.',
              })
            : renderConcept1Unavailable({
                title: 'Policy review status',
                message: 'Policy review distribution not available for this tenant on the dashboard preview.',
                demo: !m.connected,
              }),
    },
  ];
  return slides;
}

export function renderConcept1Carousel(panelKey, slides) {
  const slideHtml = slides
    .map(
      (s, i) => `<div class="ri-dash-c1-carousel__slide" data-slide-index="${i}" data-slide-id="${esc(s.id)}" data-slide-title="${esc(s.title)}" data-slide-sub="${esc(s.sub)}" id="c1-slide-${esc(panelKey)}-${i}" role="group" aria-roledescription="slide" aria-label="${esc(s.title)}">
        ${s.body}
      </div>`,
    )
    .join('');

  const initialTitle = slides[0]?.title || '';

  return `<div class="ri-dash-c1-carousel" data-c1-carousel="${esc(panelKey)}" data-c1-slide-count="${slides.length}" tabindex="0" role="region" aria-roledescription="carousel" aria-label="${esc(panelKey)} graph carousel">
    <div class="ri-dash-c1-carousel__toolbar">
      <button type="button" class="ri-dash-c1-carousel__chev ri-dash-c1-carousel__chev--prev" data-c1-prev aria-label="Previous chart">‹</button>
      <p class="ri-dash-c1-carousel__title" data-c1-title aria-live="polite">${esc(initialTitle)}</p>
      <button type="button" class="ri-dash-c1-carousel__chev ri-dash-c1-carousel__chev--next" data-c1-next aria-label="Next chart">›</button>
    </div>
    <div class="ri-dash-c1-carousel__viewport" data-c1-viewport>
      <div class="ri-dash-c1-carousel__track" data-c1-track>${slideHtml}</div>
    </div>
  </div>`;
}