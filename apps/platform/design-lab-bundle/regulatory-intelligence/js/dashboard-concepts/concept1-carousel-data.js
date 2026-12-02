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
import {
  buildPublicationTypeDoughnutSegments,
  publicationTrendChartFootnote,
  publicationTypeChartFootnote,
} from './concept1-publication-analytics.js';
import { businessDemoFootnote, withOrganisationNote, REGISTER_FOOTNOTES } from './concept1-business-copy.js';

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

const demoFoot = businessDemoFootnote;

function operationalUnavailableSlides(m, panelTitle) {
  if (m.connected || !(m.suppressDemo || m.operational)) return null;
  return [
    {
      id: 'tenant-data-required',
      title: panelTitle,
      sub: 'Sign in required',
      body: renderConcept1Unavailable({
        title: panelTitle,
        message:
          'Sign in with an authorised organisation session to view live operational data.',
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
  const st = getState();
  const monthly = concept1MonthlySeries();
  const rec = m.kpiReconciliation || buildKpiReconciliationEvidence(m);
  const pubRec = rec.publications || {};
  const orgLine = m.connected ? organisationScopeFootnote(st) : '';
  const trendFootnote = m.connected
    ? publicationTrendChartFootnote(pubRec, { sparse: monthly.sparse, orgLine })
    : monthly.sparse
      ? demoFoot(m)
      : demoFoot(m);

  const regulators = countBy(pubs, (p) => p.regulator || p.display?.regulator || p.metadata?.regulator);
  const typePack = buildPublicationTypeDoughnutSegments(pubs, { topN: 5 });

  const stats = m.stats || computeDashboardStats();
  const cat = m.connected ? getConnectedCatalogue(st) : null;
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
        obligationTrendGap = `${dated.length} obligation(s) have dates but none fall in the last six months.`;
      }
    } else if (obls.length) {
      obligationTrendGap = `${obls.length} obligation(s) loaded — effective_date and due_date are unset on all rows.`;
    } else {
      const n = cat?.tenantWorkCounts?.obligations ?? 0;
      obligationTrendGap =
        n === 0
          ? '0 operational obligations for this organisation (verified obligation findings live in triage, not this register).'
          : 'No obligations in the current register.';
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
      sub: 'Publications grouped by regulator',
      body:
        regulators.length > 0
          ? renderConcept1HBoxChart(regulators, {
              ariaLabel: 'Publications by regulator',
              footnote: m.connected ? withOrganisationNote(st, REGISTER_FOOTNOTES.publications) : demoFoot(m),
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
      sub: 'Share of catalogue by document type (includes Other)',
      body:
        typePack.segments.length > 0
          ? renderConcept1ObligationDoughnut(typePack.segments, {
              ariaLabel: 'Publications by type',
              percentDenominator: typePack.catalogueTotal,
              footnote: m.connected
                ? publicationTypeChartFootnote(pubRec, orgLine)
                : demoFoot(m),
            })
          : renderConcept1Unavailable({
              title: 'Publications by type',
              message: 'Publication type is not recorded on items in your catalogue.',
              demo: !m.connected,
            }),
    },
    {
      id: 'obligation-trend',
      title: 'Obligation trend',
      sub: m.connected
        ? 'Scheduled effective and due dates by month (not historical creation volume)'
        : 'Effective dates by month (preview scenario only)',
      body: obligationTrend
        ? renderConcept1LineSeries(obligationTrend, {
            ariaLabel: 'Obligation effective dates by month',
            footnote: m.connected
              ? 'Monthly counts from obligation effective and due dates (last six months).'
              : demoFoot(m),
          })
        : m.connected && (cat?.tenantWorkCounts?.obligations ?? 0) === 0 && !obligationTrend
          ? renderConcept1ZeroState({
              title: 'Obligation trend',
              message: obligationTrendGap,
              rows: [{ label: 'Operational obligations', value: 0 }],
              footnote: 'Operational obligations register.',
            })
          : renderConcept1Unavailable({
              title: 'Obligation trend',
              message: m.connected
                ? obligationTrendGap ||
                  'Monthly obligation trend unavailable — obligation rows lack populated effective or due dates.'
                : 'Preview scenario only — sign in for live obligation dates.',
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
              ? `Consultation closing dates (one row per publication). ${scopeFn()}`
              : demoFoot(m),
          })
        : m.connected && (consult.trackerTotal ?? 0) === 0
          ? renderConcept1ZeroState({
              title: 'Consultation deadlines',
              message:
                '0 consultation-type publications in Consultation Tracker for this organisation (not inferred from general catalogue rows).',
              rows: consultMonths,
              footnote: `Consultation deadlines over the next 12 months. ${scopeFn()}`,
            })
          : m.connected && !consultHasData
            ? renderConcept1ZeroState({
                title: 'Consultation deadlines',
                message: `${consult.withClosingDate ?? 0} consultation(s) have closing dates; none fall in the next 12 months.`,
                rows: [
                  { label: 'Consultations (tracker)', value: consult.trackerTotal ?? 0 },
                  { label: 'With closing date', value: consult.withClosingDate ?? 0 },
                ],
                footnote: withOrganisationNote(st, 'Consultation deadlines only — separate from the regulatory calendar.'),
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
        footnote: m.connected ? withOrganisationNote(st, 'Impact assessment summary for your organisation.') : demoFoot(m),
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
      ? 'No operational obligations in the current register.'
      : `Status breakdown for ${obligModel.count} operational obligation(s). ${organisationScopeFootnote(getState())}`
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
              message: 'No operational obligations to show by status.',
              rows: [{ label: 'Operational obligations', value: 0 }],
              footnote: obligFootnote,
            })
          : renderConcept1ObligationDoughnut(obligSegments, {
              ariaLabel: 'Obligation status distribution',
              footnote: obligFootnote,
            }),
    },
    {
      id: 'risk-distribution',
      title: 'Risk distribution',
      sub: 'Severity breakdown from register rows',
      body:
        risks.length > 0
          ? renderConcept1HBoxChart(aggregateSeverity(risks), {
              ariaLabel: 'Risk severity distribution',
              footnote: m.connected ? withOrganisationNote(st, REGISTER_FOOTNOTES.risks) : demoFoot(m),
            })
          : renderConcept1Unavailable({
              title: 'Risk distribution',
              message: m.connected
                ? 'Risk summary is available; severity breakdown needs individual risk records with ratings.'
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
              footnote: m.connected ? withOrganisationNote(st, REGISTER_FOOTNOTES.controls) : demoFoot(m),
            })
          : renderConcept1Unavailable({
              title: 'Control effectiveness',
              message: 'Control count is available; effectiveness ratings are not yet on individual control records.',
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
              footnote: m.connected ? withOrganisationNote(st, REGISTER_FOOTNOTES.assurance) : demoFoot(m),
            })
          : m.connected
            ? renderConcept1ZeroState({
                title: 'Assurance results',
                message:
                  (cat?.tenantGovernanceCounts?.assuranceReviews ?? 0) === 0
                    ? 'No assurance reviews in your register.'
                    : 'Assurance reviews exist but detail is still loading.',
                rows: [
                  {
                    label: 'Assurance reviews',
                    value: cat?.tenantGovernanceCounts?.assuranceReviews ?? 0,
                  },
                  { label: 'Findings', value: cat?.tenantGovernanceCounts?.findings ?? 0 },
                ],
                footnote: withOrganisationNote(st, REGISTER_FOOTNOTES.assurance),
              })
            : renderConcept1Unavailable({
                title: 'Assurance results',
                message: 'Assurance outcomes are not available for this view.',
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
                ? 'No remediation actions in your register.'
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
              footnote: m.connected ? withOrganisationNote(st, REGISTER_FOOTNOTES.findings) : demoFoot(m),
            })
          : m.connected
            ? renderConcept1HBoxChart(
                [
                  { label: 'Open findings', value: m.tenantSummary?.findingsOpen ?? 0 },
                  { label: 'Not triaged (catalogue)', value: m.stats?.notTriaged ?? 0 },
                  { label: 'Triage persisted', value: m.stats?.triagePersisted ?? 0 },
                ],
                { ariaLabel: 'Findings and triage summary counts', footnote: withOrganisationNote(st, 'Summary counts — detailed finding status is not loaded.') },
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
  const st = getState();
  const exposureRows = buildConcept1ExposureRows(m);
  const exposureNote = m.connected
    ? withOrganisationNote(st, 'Register activity indicators — not a composite exposure score.')
    : 'Illustrative linkage counts — not a composite exposure score.';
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
              ? withOrganisationNote(st, 'Percentages are based on operational obligations.')
              : demoFoot(m),
          })
        : m.connected && oblCov.noObligationsToAssess
          ? renderConcept1ZeroState({
              title: 'Obligation-to-control coverage',
              message: 'No obligations to assess.',
              rows: oblCov.rows.filter((r) => !String(r.label).includes('%')),
              footnote: withOrganisationNote(st, 'Control and risk mappings to obligations.'),
            })
        : m.connected
          ? renderConcept1ZeroState({
              title: 'Obligation-to-control coverage',
              message:
                'No operational obligations; controls and risks may still reference other obligations.',
              rows: oblCov.rows,
              footnote: withOrganisationNote(st, 'Links between obligations, controls and risks.'),
            })
          : renderConcept1Unavailable({
              title: 'Obligation-to-control coverage',
              message: 'Obligation mapping is not available in this view.',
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
            message: 'Risk-to-control linkage requires risk records with control mappings.',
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
            message: 'Assurance coverage requires control testing detail on individual records.',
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
              message: `${evidenceCov.evidenceInventory} evidence item(s) on file — obligation linkage needs operational obligations (none loaded).`,
              rows: evidenceCov.rows,
              footnote: withOrganisationNote(st, 'Evidence inventory — not the same as obligation coverage.'),
            })
          : renderConcept1HBoxChart(evidenceCov.rows, {
              ariaLabel: evidenceCov.inventoryOnly ? 'Evidence inventory' : 'Evidence and obligation linkage',
              footnote: m.connected
                ? evidenceCov.inventoryOnly
                  ? organisationScopeFootnote(st)
                  : withOrganisationNote(st, 'Evidence linked to obligations where recorded.')
                : demoFoot(m),
            })
        : m.connected
          ? renderConcept1ZeroState({
              title: 'Evidence coverage',
              message: 'No evidence items in your register.',
              rows: evidenceCoverageRows(cat, obls).rows,
              footnote: withOrganisationNote(st, REGISTER_FOOTNOTES.evidence),
            })
          : renderConcept1Unavailable({
              title: 'Evidence coverage',
              message: 'Evidence linkage is not available in this view.',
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
                    ? 'No policies in your register.'
                    : 'Policies are present but review status is not recorded.',
                rows: [{ label: 'Policies', value: cat?.tenantGovernanceCounts?.policies ?? 0 }],
                footnote: withOrganisationNote(st, REGISTER_FOOTNOTES.policies),
              })
            : renderConcept1Unavailable({
                title: 'Policy review status',
                message: 'Policy review distribution is not available in this view.',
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