import {
  getState,
  getChange,
  getObligation,
  getControl,
  getEvidence,
  getPublication,
  personName,
  scenarioFilter,
} from './store.js';
import { collectRelatedForChange, getAuditEventsFor } from './relationships.js';
import {
  esc,
  badge,
  dataTable,
  formatDate,
  linkRecord,
  pageHeader,
  notFoundState,
  recordLane,
  executiveSummary,
  sectionHeader,
  intelligenceLabel,
} from './components.js';
import {
  tplWorkflowPage,
  tplTableShell,
  tplPagination,
  tplEmpty,
  tplRegisterDetailAside,
  tplBadge,
  tplSearch,
} from './design-system/ops-layouts.js';
import {
  assuranceMetrics,
  filterAssuranceReviews,
  getAssuranceReview,
  getAssuranceOpinion,
  getIndependenceStatus,
  getAssuranceMethodology,
  getAssuranceStatusForChange,
  getObligationCoverage,
  getEvidenceCoverage,
  getEvidenceQuality,
  getEvidenceAgeing,
  getControlAssurance,
  getAssurancePack,
  getAssurancePackCompleteness,
  getBoardPack,
  getCurrentReportingPeriod,
  getPreviousReportingPeriod,
  getPeriodDeltas,
  getPeriodTrendMetrics,
  getBoardAttentionItems,
  getManagementAttestation,
  ratingLabel,
  getFindingsForReview,
  FINDING_CATEGORIES,
} from './assurance-helpers.js';
import { getEvidenceAssuranceStatus } from './governance-helpers.js';
import { filterByScenario } from './relationships.js';
import { guardConnectedDemoSubroute } from './platform/connected-route-guard.js';
import { isConnectedBackendActive } from './platform/connected-mode.js';
import {
  connectedCatalogueBanner,
  findingHasRelationshipHints,
  getConnectedCatalogue,
  isConnectedCatalogueReady,
} from './platform/connected-catalogue.js';
import {
  getEntityWorkflowEventsLoadError,
  isEntityWorkflowEventsLoading,
} from './platform/connected-entity-audit.js';
import { connectedWorkModeBanner } from './platform/connected-display.js';
import { isConnectedFindingWritesEnabled, isConnectedAssuranceWritesEnabled } from './platform/connected-mode.js';
import {
  renderConnectedFindingCreatePanel,
  renderConnectedFindingRelationshipsPanel,
  renderConnectedFindingRemediationPanel,
  renderConnectedFindingWorkflowPanel,
} from './platform/connected-finding-panels.js';
import {
  getViewAssuranceReviews,
  getViewAuthorisedUatAssuranceReviews,
  getViewFindings,
  getViewAuthorisedUatFindings,
  getFinding,
  getConnectedAssurance,
  getConnectedGovernanceMetrics,
} from './store.js';
import {
  connectedReadOnlyGovernanceBanner,
  connectedRegisterEmpty,
  connectedAssuranceResultBadge,
  renderConnectedGovernanceMetrics,
} from './platform/connected-governance-ui.js';
import {
  renderConnectedAssuranceCreatePanel,
  renderConnectedAssuranceHistoryNote,
  renderConnectedAssuranceRelationshipsPanel,
  renderConnectedAssuranceOutcomePanel,
  renderConnectedAssuranceExecutionPanel,
  renderConnectedAssuranceWorkflowPanel,
} from './platform/connected-assurance-panels.js';
export function renderDashboardAssuranceSummary() {
  const s = getState();
  const m = assuranceMetrics(s, s.scenarioId);
  return `<section class="ri-panel ri-panel--compact">
    <h3>Regulatory assurance</h3>
    <ul class="ri-stats-inline">
      <li>High-materiality changes <strong>${m.significantChanges}</strong></li>
      <li>Assurance reviews due <strong>${m.reviewsDue}</strong></li>
      <li>Open findings <strong>${m.openFindings}</strong></li>
      <li>Obligation coverage gaps <strong>${m.obligationGaps}</strong></li>
    </ul>
    <p><a href="#/assurance">Assurance dashboard</a> · <a href="#/reports/board">Board report</a></p>
  </section>`;
}

export function renderChangeAssurancePanel(changeId) {
  const s = getState();
  const st = getAssuranceStatusForChange(s, changeId);
  const pack = st.packId ? getAssurancePack(s, st.packId) : null;
  const comp = pack ? getAssurancePackCompleteness(s, pack.id) : null;
  const att = (s.managementAttestations || []).filter((a) => a.scope?.includes(changeId) || a.supportingReviewIds?.some((rid) => {
    const r = getAssuranceReview(s, rid);
    return r?.changeId === changeId;
  }));
  const openFindings = (s.assuranceFindings || []).filter((f) => f.changeId === changeId && f.status !== 'Closed');

  const opinionReview = st.primaryReviewId ? getAssuranceReview(s, st.primaryReviewId) : null;
  const opinionBlock = opinionReview
    ? executiveSummary({
        eyebrow: 'ASSURANCE OPINION',
        title: ratingLabel(opinionReview.assuranceRating),
        narrative: esc(opinionReview.assuranceOpinion || 'Independent assurance opinion recorded for this change.'),
        meta: `<span class="ri-mono">${esc(opinionReview.id)}</span> · <span class="ri-muted">Reviewer: ${esc(personName(s, opinionReview.reviewerId))} · ${badge(opinionReview.reviewStatus)}</span>`,
        aside: `<a class="ri-btn ri-btn--sm ri-btn--primary" href="#/assurance/${esc(opinionReview.id)}">Open assurance review ${esc(opinionReview.id)}</a>`,
      })
    : '';

  return `<section class="ri-assurance-block" id="assurance-${esc(changeId)}">
    ${intelligenceLabel('Regulatory assurance')}
    <h2 class="ri-section-head__title">Implementation &amp; independent assurance</h2>
    <p class="ri-muted">Assurance evaluates implementation effectiveness — separate from governance approvals and AI recommendations.</p>
    ${opinionBlock}
    <dl class="ri-dl ri-dl--wide">
      <dt>Implementation health</dt><dd>${badge(st.implementationHealth.status)} ${esc(st.implementationHealth.reasons.join('; ') || '')}</dd>
      <dt>Assurance review</dt><dd>${badge(st.reviewStatus)}</dd>
      <dt>Assurance rating (independent)</dt><dd>${badge(st.assuranceRating)}</dd>
      <dt>Residual regulatory concern</dt><dd>${badge(st.residualConcern)}</dd>
      <dt>Assurance staleness</dt><dd>${badge(st.staleness.status)} ${esc(st.staleness.reason || '')}</dd>
      <dt>Assurance variance</dt><dd>${badge(st.variance.variance)} <span class="ri-muted">${esc(st.variance.detail)}</span></dd>
    </dl>
    <h3>Assurance layers</h3>
    <ul>
      <li>Management: <strong>${esc(st.layers.management)}</strong></li>
      <li>Compliance / Risk assurance: <strong>${esc(st.layers.complianceAssurance)}</strong></li>
      <li>Internal Audit: <strong>${esc(st.layers.internalAudit)}</strong></li>
    </ul>
    <h3>Open assurance findings</h3>
    <ul>${openFindings.map((f) => `<li><a href="#/finding/${esc(f.id)}">${esc(f.id)}</a> — ${badge(f.severity)} ${esc(f.title)}</li>`).join('') || '<li class="ri-muted">None</li>'}</ul>
    <h3>Management attestation</h3>
    <ul>${att.map((a) => `<li><a href="#/management-attestation/${esc(a.id)}">${esc(a.id)}</a> — ${badge(a.status)} · ${esc(a.qualification)}</li>`).join('') || '<li class="ri-muted">None</li>'}</ul>
    ${st.primaryReviewId ? `<p><a class="ri-btn ri-btn--sm ri-btn--primary" href="#/assurance/${esc(st.primaryReviewId)}">Open assurance review</a></p>` : ''}
    ${pack ? `<p><a class="ri-btn ri-btn--sm ri-btn--ghost" href="#/assurance-pack/${esc(pack.id)}">Assurance / Evidence Pack</a> — Pack completeness (indicator): <strong>${comp?.packCompleteness ?? '—'}%</strong></p>` : ''}
    ${getChange(changeId)?.governanceReviewRequired ? `<p><button type="button" class="ri-btn ri-btn--sm ri-btn--ghost" data-mark-assurance-stale data-change-id="${esc(changeId)}">Mark assurance stale (source update demo)</button></p>` : ''}
  </section>`;
}

export function renderObligationCoveragePanel(obligationId) {
  const cov = getObligationCoverage(getState(), obligationId);
  if (!cov) return '';
  const checkRows = Object.values(cov.checks).map(
    (c) => `<tr><td>${esc(c.label)}</td><td>${c.ok ? badge('Complete') : badge('Gap')}</td><td>${esc(c.detail)}</td></tr>`
  );
  return `<section class="ri-panel">
    <h3>Obligation coverage</h3>
    <p>Overall coverage indicator (demo): <strong>${cov.overallCoverageIndicator}%</strong> — <em>not a compliance probability score</em></p>
    <p>Status: ${badge(cov.coverageStatus)}</p>
    ${dataTable(['Check', 'Result', 'Detail'], checkRows)}
    ${cov.gaps.length ? `<p><strong>Gaps:</strong> ${cov.gaps.map((g) => esc(g)).join(', ')}</p>` : '<p class="ri-muted">No derived gaps.</p>'}
  </section>`;
}

export function viewAssuranceDashboard() {
  const s = getState();
  if (isConnectedBackendActive(s)) {
    const reviews = getViewAssuranceReviews();
    const uatReviews = getViewAuthorisedUatAssuranceReviews();
    const findings = getViewFindings();
    const writesAssurance = isConnectedAssuranceWritesEnabled(s);
    const reviewRows = reviews.map(
      (r) => `<tr><td><a href="#/assurance/${esc(r.id)}">${esc(r.id.slice(0, 8))}…</a></td>
        <td>${esc(r.reviewType)}</td><td>${connectedAssuranceResultBadge(r.result)}</td>
        <td>${formatDate(r.reviewDate)}</td><td>${esc(r.reviewer || '—')}</td>
        <td>${badge(r.dataProvenance || 'operational')}</td></tr>`,
    );
    const uatReviewRows = uatReviews.map(
      (r) => `<tr><td><a href="#/assurance/${esc(r.id)}">${esc(r.id.slice(0, 8))}…</a></td>
        <td>${esc(r.reviewType)}</td><td>${connectedAssuranceResultBadge(r.result)}</td>
        <td>${formatDate(r.reviewDate)}</td><td>${esc(r.reviewer || '—')}</td>
        <td>${badge(r.dataProvenance || 'uat_authorised')}</td></tr>`,
    );
    const findingRows = findings.map(
      (f) => `<tr><td><a href="#/finding/${esc(f.id)}">${esc(f.id.slice(0, 8))}…</a></td>
        <td>${esc(f.title)}</td><td>${badge(f.severity)}</td><td>${badge(f.status)}</td><td>${formatDate(f.dueDate)}</td></tr>`,
    );
    const uatAssuranceSection = `<section class="ri-panel"><h2>Authorised UAT assurance register</h2>
        ${uatReviewRows.length ? dataTable(['ID', 'Type', 'Result', 'Review date', 'Reviewer', 'Provenance'], uatReviewRows) : connectedRegisterEmpty('Authorised UAT assurance reviews')}
      </section>`;
    return `${pageHeader('Assurance', writesAssurance ? 'Tenant assurance · connected read/write' : 'Tenant assurance · connected read-only')}
      ${connectedCatalogueBanner(s)}
      ${writesAssurance ? connectedWorkModeBanner(s) : connectedReadOnlyGovernanceBanner(s)}
      ${renderConnectedAssuranceCreatePanel()}
      ${renderConnectedFindingCreatePanel()}
      ${renderConnectedAssuranceHistoryNote()}
      <section class="ri-panel"><h2>Operational assurance register</h2>
        ${reviewRows.length ? dataTable(['ID', 'Type', 'Result', 'Review date', 'Reviewer', 'Provenance'], reviewRows) : connectedRegisterEmpty('operational assurance reviews')}
        <p class="ri-muted">Operational dashboard metrics exclude Authorised UAT reviews (metadata partition).</p>
      </section>
      ${uatAssuranceSection}
      <section class="ri-panel"><h2>Operational findings</h2>
        ${findingRows.length ? dataTable(['ID', 'Title', 'Severity', 'Status', 'Due'], findingRows) : connectedRegisterEmpty('findings')}
      </section>
      <p class="ri-muted">Board packs, management attestations and demo assurance opinions are unavailable in connected mode (Design Lab demonstration only).</p>`;
  }
  const m = assuranceMetrics(s, s.scenarioId);
  const reviews = filterAssuranceReviews(s, s.scenarioId);
  const findings = (s.assuranceFindings || []).filter((f) => {
    if (s.scenarioId === 'all') return true;
    const ch = f.changeId ? s.changes.find((c) => c.id === f.changeId) : null;
    return ch?.scenario === s.scenarioId;
  });
  const sigChanges = scenarioFilter(s.changes).filter((c) => c.materiality === 'High');
  const changeRows = sigChanges.map((c) => {
    const st = getAssuranceStatusForChange(s, c.id);
    return `<tr><td>${linkRecord('Regulatory Change', c.id, c.id)}</td><td>${badge(c.status)}</td><td>${badge(st.implementationHealth.status)}</td>
      <td>${badge(st.assuranceRating)}</td><td>${badge(st.residualConcern)}</td>
      <td>${st.primaryReviewId ? `<a href="#/assurance/${esc(st.primaryReviewId)}">Review</a>` : '—'}</td></tr>`;
  });
  const findingRows = findings
    .filter((f) => f.status !== 'Closed')
    .map(
      (f) => `<tr><td><a href="#/finding/${esc(f.id)}">${esc(f.id)}</a></td><td>${badge(f.severity)}</td><td>${esc(f.title)}</td>
        <td>${badge(f.status)}</td><td>${formatDate(f.dueDate)}</td><td>${personName(s, f.ownerId)}</td></tr>`
    );
  const attRows = (s.managementAttestations || [])
    .filter((a) => a.status !== 'Completed' || s.scenarioId === 'all' || a.scope?.includes('CHG-001'))
    .slice(0, 6)
    .map(
      (a) => `<tr><td><a href="#/management-attestation/${esc(a.id)}">${esc(a.id)}</a></td><td>${esc(a.period)}</td><td>${badge(a.status)}</td><td>${esc(a.qualification)}</td></tr>`
    );

  const flagship = getAssuranceReview(s, 'AR-CHG-001-COMP') || reviews.find((r) => r.independentReview && r.reviewStatus === 'Complete');
  const opinionLead = flagship
    ? executiveSummary({
        eyebrow: 'ASSURANCE OPINION',
        title: ratingLabel(flagship.assuranceRating),
        narrative: esc(flagship.assuranceOpinion || 'No opinion narrative in demo data.'),
        meta: `Residual concern: ${badge(flagship.residualConcern || '—')} · Next review ${formatDate(flagship.nextReviewDate)}`,
        aside: `<a class="ri-btn ri-btn--primary" href="#/assurance/${esc(flagship.id)}">Open review ${esc(flagship.id)}</a>`,
      })
    : '';

  const firstFinding = findings.find((f) => f.status !== 'Closed');
  const aside = firstFinding
    ? tplRegisterDetailAside({
        title: firstFinding.title,
        idLabel: { href: `#/finding/${firstFinding.id}`, text: `${firstFinding.id} · ${firstFinding.severity || '—'}` },
        metaHtml: `${tplBadge(String(firstFinding.severity || 'med').toLowerCase(), firstFinding.severity || '—')}${tplBadge(String(firstFinding.status || 'open').toLowerCase().replace(/\s+/g, '-'), firstFinding.status || '—')}`,
        bodyHtml: `<p>Due ${formatDate(firstFinding.dueDate)}. Open the finding for owner, validation and linked assurance review.</p>`,
        actionsHtml: `<a class="ri-ds-btn ri-ds-btn--primary" href="#/finding/${firstFinding.id}">Open finding</a>
          <a class="ri-ds-btn ri-ds-btn--secondary" href="#/reports/board">Board report</a>`,
      })
    : `<h3 class="ri-ds-panel__title">Assurance detail</h3><p class="ri-muted">Select a change or finding row to inspect assurance status.</p>
      <a class="ri-ds-btn ri-ds-btn--secondary" href="#/reports/board">Board report</a>`;
  return `${tplWorkflowPage({
    title: 'Regulatory Assurance',
    desc: 'Implementation health and independent opinions — full-width overview with workflow stages and a collapsible detail drawer.',
    demo: true,
    detailInDrawer: true,
    stages: [
      { label: 'Implement', done: true },
      { label: 'Assure', active: true },
      { label: 'Attest', done: false },
      { label: 'Report', done: false },
    ],
    summaryItems: [
      ['Significant changes', String(m.significantChanges)],
      ['Reviews due', String(m.reviewsDue)],
      ['Open findings', String(m.openFindings)],
      ['High findings', String(m.highFindings)],
    ],
    primaryHtml: `${opinionLead}
      <section class="ri-ds-panel" style="margin-top:14px"><h3 class="ri-ds-panel__title">Significant regulatory changes — assurance</h3>
        ${dataTable(['Change', 'Implementation', 'Health', 'Assurance rating', 'Residual concern', 'Review'], changeRows)}
      </section>
      <section class="ri-ds-panel" style="margin-top:14px"><h3 class="ri-ds-panel__title">Open assurance findings</h3>
        ${dataTable(['ID', 'Severity', 'Title', 'Status', 'Due', 'Owner'], findingRows, 'No open findings')}
      </section>
      <section class="ri-ds-panel" style="margin-top:14px"><h3 class="ri-ds-panel__title">Management attestations</h3>
        ${dataTable(['ID', 'Period', 'Status', 'Qualification'], attRows)}
      </section>
      <section class="ri-ds-panel" style="margin-top:14px"><h3 class="ri-ds-panel__title">Assurance reviews</h3>
        <ul>${reviews
          .slice(0, 8)
          .map(
            (r) =>
              `<li><a class="ri-ds-link" href="#/assurance/${esc(r.id)}">${esc(r.id)}</a> — ${esc(r.assuranceType)} · ${badge(r.reviewStatus)} · ${ratingLabel(r.assuranceRating)}</li>`,
          )
          .join('')}</ul>
      </section>
      <p><a class="ri-ds-link" href="#/reports/board">Board / Executive report</a> · <a class="ri-ds-link" href="#/reports/period-changes">What changed since last committee?</a></p>`,
    asideHtml: aside,
  })}`;
}

export function viewAssuranceReview(id) {
  const s = getState();
  if (isConnectedBackendActive(s)) {
    const cat = getConnectedCatalogue(s);
    const detail = cat.assuranceDetailsById?.[id];
    const fromList =
      cat.assuranceReviews?.find((x) => x.id === id) ||
      cat.authorisedUatAssuranceReviews?.find((x) => x.id === id);
    if (!fromList && !detail) {
      if (isConnectedCatalogueReady(s)) {
        return `${connectedCatalogueBanner(s)}
          ${connectedReadOnlyGovernanceBanner(s)}
          ${notFoundState('Assurance review', id)}`;
      }
      return `${connectedCatalogueBanner(s)}
        ${connectedReadOnlyGovernanceBanner(s)}
        <p class="ri-muted" data-connected-assurance-loading="true">Loading tenant assurance review from staging…</p>`;
    }
    const r = getConnectedAssurance(id);
    if (!r) {
      return `${connectedCatalogueBanner(s)}
        ${connectedReadOnlyGovernanceBanner(s)}
        <p class="ri-muted" data-connected-assurance-loading="true">Loading tenant assurance review from staging…</p>`;
    }
    const detailInflight = Boolean(cat._detailInflight?.[`assuranceDetailsById:${id}`]);
    const detailError = detail?._detailLoadError;
    const linkPanelState = {
      loading: detailInflight && !detailError,
      error: detailError || null,
    };
    const auditLoading = isEntityWorkflowEventsLoading(s, 'assurance_review', id);
    const auditError = getEntityWorkflowEventsLoadError(s, 'assurance_review', id);
    const writes = isConnectedAssuranceWritesEnabled(s);
    return `${connectedCatalogueBanner(s)}
      ${writes ? connectedWorkModeBanner(s) : connectedReadOnlyGovernanceBanner(s)}
      ${pageHeader(r.reviewType || 'Assurance review', r.id.slice(0, 8))}
      <p><a href="#/assurance">← Assurance dashboard</a></p>
      <p>${connectedAssuranceResultBadge(r.result)} · ${badge(r.dataProvenance || r.labClassification || '—')}</p>
      <dl class="ri-dl">
        <dt>Provenance</dt><dd>${badge(r.dataProvenance || '—')}</dd>
        <dt>Lab class</dt><dd>${esc(r.labClassificationLabel || '—')}</dt>
        <dt>Reviewer</dt><dd>${esc(r.reviewer || '—')}</dd>
        <dt>Review date</dt><dd>${formatDate(r.reviewDate)}</dt>
        <dt>Notes</dt><dd>${esc(r.notes || '—')}</dd>
      </dl>
      ${renderConnectedAssuranceRelationshipsPanel(id, r, linkPanelState)}
      ${renderConnectedAssuranceOutcomePanel(id, r)}
      ${renderConnectedAssuranceExecutionPanel(id, r)}
      ${renderConnectedAssuranceWorkflowPanel(id, { loading: auditLoading, error: auditError })}`;
  }
  const r = getAssuranceReview(s, id);
  if (!r) return notFoundState('Assurance Review', id);
  const indep = getIndependenceStatus(s, r);
  const meth = getAssuranceMethodology(s, r.methodologyId);
  const opinion = getAssuranceOpinion(s, id);
  const findings = getFindingsForReview(s, id);

  return `${pageHeader(r.assuranceType, r.id)}
    <p><a href="#/assurance">← Assurance dashboard</a></p>
    ${recordLane('1', 'Scope', `<p>${esc(r.scope)}</p><p class="ri-muted">${formatDate(r.periodStart)} — ${formatDate(r.periodEnd)}</p>`, 'neutral')}
    ${recordLane(
      '2',
      'Reviewer / independence',
      `<dl class="ri-dl"><dt>Reviewer</dt><dd>${personName(s, r.reviewerId)}</dd>
        <dt>Line</dt><dd>${esc(r.assuranceLine || '—')}</dd>
        <dt>Independence</dt><dd>${badge(indep.status)} — ${esc(indep.message)}</dd></dl>`,
      'human'
    )}
    ${recordLane(
      '3',
      'Methodology',
      meth
        ? `<p><strong>${esc(meth.name)}</strong> (v${esc(meth.version)})</p><p>${esc(meth.description)}</p>
           <ul>${(meth.requiredChecks || []).map((c) => `<li>${esc(c)}</li>`).join('')}</ul>`
        : '<p class="ri-muted">—</p>',
      'neutral'
    )}
    ${recordLane(
      '4',
      'Controls reviewed',
      `<ul>${(r.controlTestIds || []).map((tid) => {
        const t = s.controlTests.find((x) => x.id === tid);
        return `<li><a href="#/control-test/${esc(tid)}">${esc(tid)}</a> — ${t ? badge(t.result) : ''}</li>`;
      }).join('') || '<li class="ri-muted">None</li>'}</ul>`,
      'neutral'
    )}
    ${recordLane(
      '5',
      'Evidence reviewed',
      `<ul>${(r.evidenceIds || []).map((eid) => `<li>${linkRecord('Evidence', eid, eid)} — ${badge(getEvidenceAssuranceStatus(s.evidence.find((e) => e.id === eid) || {}))}</li>`).join('') || '<li class="ri-muted">None</li>'}</ul>`,
      'neutral'
    )}
    ${recordLane(
      '6',
      'Findings',
      `<ul>${findings.map((f) => `<li><a href="#/finding/${esc(f.id)}">${esc(f.id)}</a> — ${badge(f.severity)} ${esc(f.title)}</li>`).join('') || '<li class="ri-muted">None</li>'}</ul>`,
      'neutral'
    )}
    ${recordLane(
      '7',
      'Exceptions',
      `<ul>${(r.exceptionIds || []).map((eid) => `<li><a href="#/exception/${esc(eid)}">${esc(eid)}</a></li>`).join('') || '<li class="ri-muted">None</li>'}</ul>`,
      'neutral'
    )}
    ${recordLane(
      '8',
      'Management representations',
      `<ul>${(r.attestationIds || []).map((aid) => {
        const ma = getManagementAttestation(s, aid);
        const ga = s.attestations?.find((x) => x.id === aid);
        if (ma) return `<li><a href="#/management-attestation/${esc(aid)}">${esc(aid)}</a> — management attestation</li>`;
        if (ga) return `<li><a href="#/attestation/${esc(aid)}">${esc(aid)}</a> — implementation attestation</li>`;
        return `<li>${esc(aid)}</li>`;
      }).join('') || '<li class="ri-muted">None</li>'}</ul>`,
      'human'
    )}
    ${recordLane(
      '9',
      'Assurance opinion',
      `<p><strong>Assurance conclusion:</strong> ${badge(ratingLabel(r.assuranceRating))}</p>
       <p>${esc(r.assuranceOpinion || '—')}</p>
       <p class="ri-muted">This is an assurance opinion — not regulatory approval or certification.</p>`,
      'ai'
    )}
    ${recordLane('10', 'Residual concern & next review', `<p>Residual concern: ${badge(r.residualConcern || '—')}</p><p>Next review: ${formatDate(r.nextReviewDate)}</p>`, 'neutral')}
    <section class="ri-panel"><h3>Audit</h3>
      <ul>${getAuditEventsFor('Assurance Review', id).slice(0, 8).map((e) => `<li>${formatDate(e.timestamp)} — ${esc(e.action)} (${esc(e.user)})</li>`).join('') || '<li class="ri-muted">See audit trail</li>'}</ul>
    </section>`;
}

export function viewFindingsList() {
  const s = getState();
  const connected = isConnectedBackendActive(s);
  const writes = connected && isConnectedFindingWritesEnabled(s);
  const list = connected ? getViewFindings() : [];
  const uatList = connected ? getViewAuthorisedUatFindings() : [];
  const rows = list.map(
    (f) => `<tr><td><a href="#/finding/${esc(f.id)}">${esc(f.id.slice(0, 8))}</a></td><td>${esc(f.title)}</td>
      <td>${badge(f.severity)}</td><td>${badge(f.status)}</td><td>${esc(f.owner || '—')}</td><td>${formatDate(f.dueDate)}</td>
      <td>${badge(f.dataProvenance || 'operational')}</td></tr>`,
  );
  const uatRows = uatList.map(
    (f) => `<tr><td><a href="#/finding/${esc(f.id)}">${esc(f.id.slice(0, 8))}</a></td><td>${esc(f.title)}</td>
      <td>${badge(f.severity)}</td><td>${badge(f.status)}</td><td>${esc(f.owner || '—')}</td><td>${formatDate(f.dueDate)}</td>
      <td>${badge(f.dataProvenance || 'uat_authorised')}</td></tr>`,
  );
  const uatSection = connected
    ? `<section class="ri-panel"><h2>Authorised UAT findings register</h2>
    ${uatRows.length ? dataTable(['ID', 'Title', 'Severity', 'Status', 'Owner', 'Due', 'Provenance'], uatRows) : connectedRegisterEmpty('Authorised UAT findings')}
    </section>`
    : '';
  const subtitle = connected
    ? writes
      ? 'Tenant assurance findings · connected read/write when enabled'
      : 'Tenant assurance findings · connected read-only'
    : 'DEMO';
  return `${pageHeader('Findings', subtitle)}
    ${connected ? connectedCatalogueBanner(s) : ''}
    ${connected ? (writes ? connectedWorkModeBanner(s) : connectedReadOnlyGovernanceBanner()) : ''}
    ${writes ? renderConnectedFindingCreatePanel() : ''}
    <section class="ri-panel"><h2>Operational findings register</h2>
    ${rows.length ? dataTable(['ID', 'Title', 'Severity', 'Status', 'Owner', 'Due', 'Provenance'], rows) : connected ? connectedRegisterEmpty('findings') : '<p class="ri-muted">Connect staging to load findings.</p>'}
    </section>
    ${uatSection}`;
}

export function viewFinding(id) {
  try {
    return viewFindingInner(id);
  } catch (err) {
    return `${pageHeader('Finding detail error', id || '—')}
      <section class="ri-panel ri-panel--warn" role="alert">
        <p>This finding view failed to render: ${esc(err?.message || String(err))}</p>
        <p><a class="ri-btn ri-btn--ghost" href="#/findings">Back to findings register</a></p>
      </section>`;
  }
}

function viewFindingInner(id) {
  const s = getState();
  if (isConnectedBackendActive(s)) {
    const cat = getConnectedCatalogue(s);
    const detail = cat.findingDetailsById?.[id];
    const fromList =
      cat.findings?.find((x) => x.id === id) || cat.authorisedUatFindings?.find((x) => x.id === id);
    if (!fromList && !detail) {
      if (isConnectedCatalogueReady(s)) {
        return `${connectedCatalogueBanner(s)}
          ${connectedReadOnlyGovernanceBanner(s)}
          ${notFoundState('Assurance Finding', id)}`;
      }
      return `${connectedCatalogueBanner(s)}
        ${connectedReadOnlyGovernanceBanner(s)}
        <p class="ri-muted" data-connected-finding-loading="true">Loading tenant finding from staging…</p>`;
    }
    const f = getFinding(id);
    if (!f) {
      return `${connectedCatalogueBanner(s)}
        ${connectedReadOnlyGovernanceBanner(s)}
        <p class="ri-muted" data-connected-finding-loading="true">Loading tenant finding from staging…</p>`;
    }
    const detailInflight = Boolean(cat._detailInflight?.[`findingDetailsById:${id}`]);
    const relationshipsResolved =
      findingHasRelationshipHints(f) || detail?._detailHydrated === true || Boolean(detail?._detailLoadError);
    const detailPending = !relationshipsResolved && detailInflight;
    const detailError = detail?._detailLoadError;
    const linkPanelState = {
      loading: detailPending && !detailError && !findingHasRelationshipHints(f),
      error: detailError || null,
    };
    const auditLoading = isEntityWorkflowEventsLoading(s, 'finding', id);
    const auditError = getEntityWorkflowEventsLoadError(s, 'finding', id);
    const writes = isConnectedFindingWritesEnabled(s);
    return `${connectedCatalogueBanner(s)}
      ${writes ? connectedWorkModeBanner(s) : connectedReadOnlyGovernanceBanner(s)}
      ${pageHeader(f.title, f.id.slice(0, 8))}
      ${detailPending ? '<p class="ri-muted" data-connected-finding-loading="true">Refreshing finding relationships from staging…</p>' : ''}
      ${detailError ? `<div class="ri-panel ri-panel--warn" role="alert"><p>Could not refresh finding relationships: ${esc(detailError)}</p><button type="button" class="ri-btn ri-btn--ghost" data-connected-finding-retry="${esc(id)}">Retry load</button></div>` : ''}
      <p>${badge(f.severity)} · ${badge(f.status)} · ${badge(f.dataProvenance || f.labClassification || '—')}</p>
      <dl class="ri-dl">
        <dt>Provenance</dt><dd>${badge(f.dataProvenance || '—')}</dd>
        <dt>Lab class</dt><dd>${esc(f.labClassificationLabel || '—')}</dd>
        <dt>Owner</dt><dd>${esc(f.owner || '—')}</dd>
        <dt>Due</dt><dd>${formatDate(f.dueDate)}</dd>
        <dt>Description</dt><dd>${esc(f.description || '—')}</dd>
      </dl>
      ${renderConnectedFindingRelationshipsPanel(id, f, linkPanelState)}
      ${writes ? renderConnectedFindingRemediationPanel(id, f) : '<p class="ri-muted">Finding status updates are read-only in this session.</p>'}
      ${renderConnectedFindingWorkflowPanel(id, { loading: auditLoading, error: auditError })}`;
  }
  const f = (s.assuranceFindings || []).find((x) => x.id === id);
  if (!f) return notFoundState('Assurance Finding', id);
  const review = getAssuranceReview(s, f.assuranceReviewId);

  return `${pageHeader(f.title, f.id)}
    <p>${badge(f.severity)} · ${badge(f.status)} · ${esc(f.category)}</p>
    <p>${esc(f.description)}</p>
    <dl class="ri-dl">
      <dt>Source review</dt><dd>${review ? `<a href="#/assurance/${esc(review.id)}">${esc(review.id)}</a>` : '—'}</dd>
      <dt>Affected entity</dt><dd>${esc(f.entityType)} ${linkRecord(f.entityType === 'Regulatory Change' ? 'Regulatory Change' : f.entityType, f.entityId, f.entityId)}</dd>
      <dt>Owner</dt><dd>${personName(s, f.ownerId)}</dd>
      <dt>Due</dt><dd>${formatDate(f.dueDate)}</dd>
      <dt>Linked risk</dt><dd>${f.linkedRiskId ? linkRecord('Risk', f.linkedRiskId, f.linkedRiskId) : '—'}</dd>
    </dl>
    <h3>Remediation</h3>
    <ul>${(f.linkedActionIds || []).map((aid) => `<li>${linkRecord('Action', aid, aid)}</li>`).join('') || '<li class="ri-muted">None</li>'}</ul>
    ${f.status === 'Remediation In Progress' || f.status === 'Open' ? `
      <button type="button" class="ri-btn ri-btn--primary" data-finding-remediation="${esc(id)}">Mark remediation complete</button>` : ''}
    ${f.status === 'Awaiting Validation' ? `
      <div class="ri-form" data-finding-validate="${esc(id)}">
        <label>Validation comments <textarea data-finding-validation-comments rows="2"></textarea></label>
        <button type="button" class="ri-btn ri-btn--primary" data-finding-validate-btn="${esc(id)}">Validate &amp; close finding</button>
      </div>` : ''}
    ${f.validatedBy ? `<p>Validated by ${personName(s, f.validatedBy)} on ${formatDate(f.validationDate)} — ${esc(f.validationComments || '')}</p>` : ''}
    <h3>Evidence</h3>
    <ul>${(f.evidenceIds || []).map((eid) => `<li>${linkRecord('Evidence', eid, eid)}</li>`).join('') || '<li class="ri-muted">None</li>'}</ul>
    <section class="ri-panel"><h3>Audit</h3>
      <ul>${getAuditEventsFor('Assurance Finding', id).map((e) => `<li>${formatDate(e.timestamp)} — ${esc(e.action)}</li>`).join('') || '<li class="ri-muted">—</li>'}</ul>
    </section>`;
}

export function viewManagementAttestation(id) {
  const blocked = guardConnectedDemoSubroute('Management attestation', {
    links: '<p><a href="#/assurance">Assurance dashboard</a></p>',
  });
  if (blocked) return blocked;
  const s = getState();
  const a = getManagementAttestation(s, id);
  if (!a) return notFoundState('Management Attestation', id);
  return `${pageHeader('Management attestation', a.id)}
    <blockquote>${esc(a.statement)}</blockquote>
    <dl class="ri-dl">
      <dt>Period</dt><dd>${esc(a.period)}</dd>
      <dt>Attestor</dt><dd>${personName(s, a.attestorId)} — ${esc(a.role)}</dd>
      <dt>Status</dt><dd>${badge(a.status)}</dd>
      <dt>Qualification</dt><dd>${badge(a.qualification)}</dd>
      ${a.qualificationExplanation ? `<dt>Qualification detail</dt><dd>${esc(a.qualificationExplanation)}</dd>` : ''}
      <dt>Mock signed</dt><dd>${a.signedAtMock ? formatDate(a.signedAtMock) : '—'}</dd>
    </dl>
    <h3>Exceptions declared</h3>
    <ul>${(a.exceptionsDeclared || []).map((eid) => `<li><a href="#/exception/${esc(eid)}">${esc(eid)}</a></li>`).join('') || '<li class="ri-muted">None</li>'}</ul>
    <h3>Linked assurance reviews</h3>
    <ul>${(a.supportingReviewIds || []).map((rid) => `<li><a href="#/assurance/${esc(rid)}">${esc(rid)}</a></li>`).join('')}</ul>
    ${a.status === 'Due' ? `<button type="button" class="ri-btn ri-btn--primary" data-mgmt-attest="${esc(id)}">Complete attestation (mock)</button>` : ''}
    <p class="ri-muted">Mock attestation — not an electronic signature.</p>`;
}

export function viewAssurancePack(id) {
  const blocked = guardConnectedDemoSubroute('Assurance pack', {
    links: '<p><a href="#/assurance">Assurance dashboard</a></p>',
  });
  if (blocked) return blocked;
  const s = getState();
  const pack = getAssurancePack(s, id);
  if (!pack) return notFoundState('Assurance Pack', id);
  const ch = getChange(pack.changeId);
  const pub = ch ? getPublication(ch.publicationId) : null;
  const related = ch ? collectRelatedForChange(ch.id) : {};
  const comp = getAssurancePackCompleteness(s, id);
  const review = (pack.assuranceReviewIds || []).map((rid) => getAssuranceReview(s, rid)).find(Boolean);

  const section = (title, body) => recordLane(title.slice(0, 2), title, body, 'neutral');

  return `${pageHeader(pack.title, pack.id)}
    <p class="ri-muted">Assurance / Evidence Pack — structured evidence trail (not a regulator submission).</p>
    <p>Pack completeness (indicator): <strong>${comp?.packCompleteness ?? '—'}%</strong> · Status: ${badge(pack.packStatus)}</p>
    ${comp?.sections ? `<ul>${Object.entries(comp.sections).map(([k, v]) => `<li>${esc(k)}: <strong>${esc(v)}</strong></li>`).join('')}</ul>` : ''}
    ${section('Regulatory source', pub ? `${linkRecord('Publication', pub.id, pub.title)}<p>${esc(ch?.sourceCitation || '')}</p>` : '—')}
    ${section('Regulatory Change', ch ? linkRecord('Regulatory Change', ch.id, ch.title) : '—')}
    ${section('Applicability decision', ch ? `<p>${badge(ch.applicabilityDecision)} — ${esc(ch.decisionMeta?.justification || '')}</p>` : '—')}
    ${section('Impact Assessment', `<ul>${(related.assessments || []).map((a) => `<li>${linkRecord('Impact Assessment', a.id, a.id)}</li>`).join('') || '<li>—</li>'}</ul>`)}
    ${section('Obligations', `<ul>${(related.obligations || []).map((o) => `<li>${linkRecord('Obligation', o.id, o.id)}</li>`).join('') || '<li>—</li>'}</ul>`)}
    ${section('Policies / Risks / Controls', `<p>Policies: ${(related.policies || []).map((p) => p.id).join(', ') || '—'}</p>
      <p>Risks: ${(related.risks || []).map((r) => r.id).join(', ') || '—'}</p>
      <p>Controls: ${(related.controls || []).map((c) => c.id).join(', ') || '—'}</p>`)}
    ${section('Implementation actions', `<ul>${(related.actions || []).map((a) => `<li>${linkRecord('Action', a.id, a.id)} — ${badge(a.status)}</li>`).join('') || '<li>—</li>'}</ul>`)}
    ${section('Evidence', `<ul>${(pack.evidenceIds || []).map((eid) => `<li>${linkRecord('Evidence', eid, eid)}</li>`).join('')}</ul>`)}
    ${section('Control tests', `<ul>${(pack.controlTestIds || []).map((tid) => `<li><a href="#/control-test/${esc(tid)}">${esc(tid)}</a></li>`).join('')}</ul>`)}
    ${section('Approvals', `<ul>${(pack.approvalIds || []).map((aid) => `<li>${esc(aid)}</li>`).join('')}</ul>`)}
    ${section('Attestations', `<ul>${(pack.attestationIds || []).map((aid) => `<li>${esc(aid)}</li>`).join('')}</ul>`)}
    ${section('Assurance Opinion', review ? `<p>${badge(ratingLabel(review.assuranceRating))}</p><p>${esc(review.assuranceOpinion || '')}</p><a href="#/assurance/${esc(review.id)}">Full review</a>` : '—')}
    ${section('Audit history', `<ul>${getAuditEventsFor('Assurance Pack', id).concat(getAuditEventsFor('Regulatory Change', pack.changeId)).slice(0, 10).map((e) => `<li>${formatDate(e.timestamp)} — ${esc(e.action)}</li>`).join('') || '<li>See audit trail</li>'}</ul>`)}
  `;
}

export function viewBoardReport() {
  const s = getState();
  if (isConnectedBackendActive(s)) {
    const cat = getConnectedCatalogue(s);
    const payload = cat.boardReport;
    if (!payload?.report) {
      return `${pageHeader('Board report', 'Connected tenant metrics')}
      ${connectedCatalogueBanner(s)}
      ${connectedWorkModeBanner(s)}
      <p class="ri-muted" data-connected-board-report-load="1">Loading board report from tenant data…</p>`;
    }
    const r = payload.report;
    const materialRows = (payload.materialChanges || []).map(
      (c) =>
        `<tr class="ri-row-link"><td><a href="#/change/${esc(c.id)}">${esc(c.title)}</a></td><td>${badge(c.materiality || '—')}</td></tr>`,
    );
    return `${pageHeader('Board report', 'Traceable tenant metrics — no invented compliance scores')}
      ${connectedCatalogueBanner(s)}
      ${connectedWorkModeBanner(s)}
      ${sectionHeader('EXECUTIVE COUNTS', 'Operational register totals', 'Each figure is counted from underlying tenant records.')}
      <section class="ri-board-section ri-metrics-row">
        <span>Open changes <strong>${r.changesOpen ?? 0}</strong></span>
        <span>Impact assessments in progress <strong>${r.impactsInProgress ?? 0}</strong></span>
        <span>Active obligations <strong>${r.obligationsActive ?? 0}</strong></span>
        <span>Overdue obligations <strong>${r.obligationsOverdue ?? 0}</strong></span>
        <span>Open findings <strong>${r.findingsOpen ?? 0}</strong></span>
        <span>Control gaps (open findings) <strong>${payload.controlGaps ?? 0}</strong></span>
        <span>Assurance reviews open <strong>${r.assuranceOpen ?? 0}</strong></span>
        <span>Actions overdue <strong>${r.actionsOverdue ?? 0}</strong></span>
      </section>
      ${sectionHeader('MATERIAL CHANGES', 'High / medium materiality (open pipeline)', '')}
      <section class="ri-board-section">
        ${materialRows.length ? dataTable(['Change', 'Materiality'], materialRows) : '<p class="ri-muted">No material changes in the open pipeline for this organisation.</p>'}
      </section>
      <p class="ri-muted">Generated ${formatDate(payload.generatedAt)} · Demo board packs and narrative opinions remain hidden in connected mode.</p>
      <p><a class="ri-btn ri-btn--primary" href="/api/ri-lab/reports/board/export" download>Download board report (PDF)</a></p>`;
  }
  const cur = getCurrentReportingPeriod(s);
  const prev = getPreviousReportingPeriod(s);
  const attention = getBoardAttentionItems(s, s.scenarioId);
  const sig = scenarioFilter(s.changes)
    .filter((c) => c.materiality === 'High')
    .map((c) => {
      const pub = getPublication(c.publicationId);
      const st = getAssuranceStatusForChange(s, c.id);
      return `<tr><td>${linkRecord('Regulatory Change', c.id, c.title)}</td><td>${esc(pub?.regulator || '—')}</td>
        <td>${badge(c.materiality)}</td><td>${formatDate(c.effectiveDate)}</td><td>${badge(c.status)}</td>
        <td>${badge(st.assuranceRating)}</td><td>${badge(st.residualConcern)}</td>
        <td>${personName(s, c.accountableExecutiveId || c.ownerId)}</td></tr>`;
    });
  const findings = (s.assuranceFindings || [])
    .filter((f) => f.status !== 'Closed' && ['High', 'Medium', 'Critical'].includes(f.severity))
    .slice(0, 8)
    .map((f) => `<li><a href="#/finding/${esc(f.id)}">${esc(f.id)}</a> — ${esc(f.title)} ${badge(f.severity)}</li>`);
  const pack = (s.boardPacks || []).find((p) => p.reportingPeriodId === cur?.id && p.status !== 'Draft') || (s.boardPacks || []).find((p) => p.id === 'BP-2026-Q4-DRAFT');
  const decisions = pack?.decisionItems || [];
  const trend = getPeriodTrendMetrics(s, cur?.id)[0]?.metrics;

  const narrative = pack?.executiveSummary || 'Regulatory implementation remains broadly controlled, with material areas requiring executive attention.';
  return `${pageHeader({
    eyebrow: 'BOARD REGULATORY POSITION',
    title: cur?.name || 'Q4 2026',
    subtitle: 'Selective management view for Board Risk Committee and executive oversight (DEMO)',
    meta: `Previous period: ${esc(prev?.name || '—')} · <a href="#/reports/period-changes">Changes since last committee</a>`,
    actions: `<a class="ri-btn ri-btn--primary" href="#/board-pack/${esc(pack?.id || 'BP-2026-Q4-DRAFT')}">Open board pack</a>`,
  })}
    ${executiveSummary({
      eyebrow: 'EXECUTIVE NARRATIVE',
      title: 'Regulatory implementation position',
      narrative: esc(narrative),
    })}
    ${sectionHeader('DECISIONS REQUIRED', 'Acknowledgements and escalations', '')}
    <ul class="ri-board-list">${decisions.map((d) => `<li><strong class="ri-mono">${esc(d.type)}</strong> — ${esc(d.text)} ${badge(d.status)}</li>`).join('') || '<li class="ri-muted">None</li>'}</ul>
    ${sectionHeader('MATERIAL CHANGES', 'Significant regulatory developments', 'High-materiality changes with assurance and implementation context.')}
    <section class="ri-board-section">
      ${dataTable(['Change', 'Regulator', 'Materiality', 'Effective', 'Implementation', 'Assurance', 'Residual', 'Accountable exec'], sig)}
    </section>
    ${sectionHeader('IMPLEMENTATION HEALTH', 'Implementation health', 'Delivery status on material changes.')}
    <section class="ri-board-section ri-board-section--compact">
      <ul>${scenarioFilter(s.changes).filter((c) => c.materiality === 'High').map((c) => {
        const h = getAssuranceStatusForChange(s, c.id).implementationHealth;
        return `<li>${esc(c.id)}: ${badge(h.status)}</li>`;
      }).join('')}</ul>
    </section>
    ${sectionHeader('ASSURANCE POSITION', 'Independent second-line opinions', 'Distinct from governance approvals and management self-assessment.')}
    <section class="ri-board-section ri-board-section--compact">
      <ul>${filterAssuranceReviews(s, s.scenarioId).filter((r) => r.independentReview && r.reviewStatus === 'Complete').slice(0, 5).map((r) =>
        `<li><a href="#/assurance/${esc(r.id)}">${esc(r.changeId || r.entityId)}</a> — ${ratingLabel(r.assuranceRating)} (${esc(r.assuranceLine)})</li>`
      ).join('')}</ul>
    </section>
    ${sectionHeader('MATERIAL FINDINGS', 'Material findings register', 'Open assurance findings requiring management attention.')}
    <section class="ri-board-section ri-board-section--compact"><ul class="ri-board-list">${findings.join('') || '<li class="ri-muted">None</li>'}</ul></section>
    ${sectionHeader('UPCOMING DATES', 'Effective dates on material changes', '')}
    <section class="ri-board-section ri-board-section--compact">
      <ul>${scenarioFilter(s.changes)
        .filter((c) => c.effectiveDate && c.materiality === 'High')
        .slice(0, 5)
        .map((c) => `<li>${formatDate(c.effectiveDate)} — ${linkRecord('Regulatory Change', c.id, c.id)}</li>`)
        .join('') || '<li class="ri-muted">None in scope</li>'}</ul>
    </section>
    ${sectionHeader('EXCEPTIONS', 'Approved risk acceptances', '')}
    <section class="ri-board-section ri-board-section--compact">
      <ul class="ri-board-list">${(s.governanceExceptions || []).filter((e) => e.status === 'Approved').map((e) =>
        `<li><a href="#/exception/${esc(e.id)}">${esc(e.id)}</a> — expires ${formatDate(e.expiryDate)}</li>`
      ).join('') || '<li class="ri-muted">None</li>'}</ul>
    </section>
    ${sectionHeader('MANAGEMENT ATTESTATIONS', 'Periodic management assurance', '')}
    <section class="ri-board-section ri-board-section--compact">
      <ul class="ri-board-list">${(s.managementAttestations || []).slice(0, 4).map((a) =>
        `<li><a href="#/management-attestation/${esc(a.id)}">${esc(a.scope)}</a> — ${badge(a.qualification)}</li>`
      ).join('') || '<li class="ri-muted">None</li>'}</ul>
    </section>
    ${sectionHeader('EXECUTIVE ATTENTION', 'Items requiring board visibility', '')}
    <section class="ri-board-section ri-board-section--compact">
      <ul class="ri-board-list">${attention.map((i) => `<li>${badge(i.severity)} <a href="${esc(i.href)}">${esc(i.title)}</a></li>`).join('') || '<li class="ri-muted">None</li>'}</ul>
    </section>
    ${sectionHeader('AI GOVERNANCE', 'Material AI issues for committee', 'Full detail in AI Governance register.')}
    <section class="ri-board-section ri-board-section--compact">
      <ul class="ri-board-list">${(s.aiAnalyses || []).filter((a) => a.groundingStatus === 'Source Conflict').slice(0, 2).map((a) =>
        `<li><a href="#/ai-analysis/${esc(a.id)}">${esc(a.entityId)}</a> — AI source conflict</li>`
      ).join('') || '<li>No material AI issues for board attention in this scenario.</li>'}</ul>
    </section>
    ${trend ? `<section class="ri-board-section ri-board-section--compact"><h3 class="ri-subhead">Period trend (demo)</h3>
      <ul><li>High-materiality open: <strong>${trend.highMaterialityOpen}</strong></li>
      <li>Overdue actions: <strong>${trend.overdueActions}</strong></li>
      <li>Open findings: <strong>${trend.openFindings}</strong></li></ul></section>` : ''}
    <p><a href="#/assurance">Assurance dashboard</a> · <a href="#/reports">All reports</a></p>`;
}

export function viewBoardPack(id) {
  const blocked = guardConnectedDemoSubroute('Board pack', {
    links: '<p><a href="#/reports/board">Board report</a></p>',
  });
  if (blocked) return blocked;
  const s = getState();
  const p = getBoardPack(s, id);
  if (!p) return notFoundState('Board Pack', id);
  const period = s.reportingPeriods?.find((x) => x.id === p.reportingPeriodId);
  const snap = p.snapshotMetrics || {};
  return `${pageHeader(p.title, `${p.id} · v${p.version}`)}
    <p class="ri-alert">Board Pack snapshot — operational data may have changed since generation (${formatDate(p.generatedAt)}).</p>
    <dl class="ri-dl">
      <dt>Reporting period</dt><dd>${esc(period?.name || p.reportingPeriodId)}</dd>
      <dt>Status</dt><dd>${badge(p.status)}</dd>
      <dt>Generated by</dt><dd>${personName(s, p.generatedBy)}</dd>
      <dt>Version</dt><dd>${p.version}${p.previousVersionId ? ` · previous <a href="#/board-pack/${esc(p.previousVersionId)}">${esc(p.previousVersionId)}</a>` : ''}</dd>
    </dl>
    <h3>Executive summary (snapshot)</h3>
    <p>${esc(p.executiveSummary || '')}</p>
    <h3>Snapshot metrics</h3>
    <ul><li>High-materiality open: <strong>${snap.highMaterialityOpen}</strong></li>
      <li>Overdue actions: <strong>${snap.overdueActions}</strong></li>
      <li>Open findings: <strong>${snap.openFindings}</strong></li>
      <li>Evidence gaps: <strong>${snap.evidenceGaps}</strong></li></ul>
    <h3>Significant changes (snapshot)</h3>
    <ul>${(p.significantChangeIds || []).map((cid) => `<li>${linkRecord('Regulatory Change', cid, cid)}</li>`).join('')}</ul>
    <h3>Findings / exceptions / attestations</h3>
    <p>Findings: ${(p.findingIds || []).join(', ')}</p>
    <p>Exceptions: ${(p.exceptionIds || []).join(', ')}</p>
    <p>Attestations: ${(p.attestationIds || []).join(', ')}</p>
    <h3>Decisions required (snapshot)</h3>
    <ul>${(p.decisionItems || []).map((d) => `<li>${esc(d.type)}: ${esc(d.text)}</li>`).join('')}</ul>
    ${p.status === 'Ready for Review' ? `<button type="button" class="ri-btn ri-btn--primary" data-board-pack-finalize="${esc(id)}">Mark Final (mock review)</button>` : ''}
    <p><a href="#/reports/board">← Board report</a></p>`;
}

export function viewPeriodChanges() {
  const blocked = guardConnectedDemoSubroute('Period change comparison', {
    links: '<p><a href="#/reports/executive">Executive summary</a></p>',
  });
  if (blocked) return blocked;
  const s = getState();
  const cur = getCurrentReportingPeriod(s);
  const prev = getPreviousReportingPeriod(s);
  const deltas = getPeriodDeltas(s, cur?.id);
  const rows = deltas.map(
    (d) => `<tr><td>${badge(d.classification)}</td><td>${esc(d.area)}</td><td>${esc(d.detail)}</td>
      <td>${d.entityId ? linkRecord(d.entityType === 'Impact Assessment' ? 'Impact Assessment' : d.entityType === 'Assurance Finding' ? 'Assurance Finding' : d.entityType === 'Regulatory Change' ? 'Regulatory Change' : d.entityType, d.entityId, d.entityId) : '—'}</td></tr>`
  );
  return `${pageHeader('What changed since last committee?', `Period comparison — ${esc(prev?.name)} → ${esc(cur?.name)} (DEMO)`)}
    <p class="ri-muted">Deterministic seeded deltas — not arbitrary historical analytics.</p>
    ${dataTable(['Classification', 'Area', 'Detail', 'Entity'], rows, 'No deltas')}
    <p><a href="#/reports/board">Board report</a></p>`;
}

export function viewAssuranceReport(sub) {
  const s = getState();
  if (isConnectedBackendActive(s)) {
    return `${pageHeader('Assurance reporting', 'Connected read-only')}
      ${connectedCatalogueBanner(s)}
      ${connectedReadOnlyGovernanceBanner()}
      <p class="ri-muted">Assurance sub-reports (obligation matrices, control coverage tables, demo opinions) use Design Lab demonstration data and are not shown in connected mode.</p>
      <p>Open <a href="#/assurance">Assurance dashboard</a> for persisted <code>assurance_reviews</code> and <code>findings</code>.</p>
      <p class="ri-muted">Requested view: ${esc(sub || 'index')}</p>`;
  }
  if (sub === 'obligation-assurance') {
    const rows = scenarioFilter(s.obligations).map((o) => {
      const cov = getObligationCoverage(s, o.id);
      return `<tr><td><a href="#/obligation/${esc(o.id)}">${esc(o.id)}</a></td><td>${esc(o.changeId || '—')}</td>
        <td>${esc(o.owner)}</td><td>${cov?.checks.policy.ok ? 'Yes' : 'No'}</td><td>${cov?.checks.control.ok ? 'Yes' : 'No'}</td>
        <td>${cov?.checks.controlEffectiveness.ok ? 'OK' : 'Weak'}</td><td>${cov?.checks.evidence.ok ? 'OK' : 'Gap'}</td>
        <td>${badge(cov?.coverageStatus)}</td><td>${esc(cov?.gaps.join(', ') || '—')}</td></tr>`;
    });
    return `${pageHeader('Obligation Assurance', 'Coverage indicators per obligation')} ${dataTable(['Obligation', 'Change', 'Owner', 'Policy', 'Control', 'Effectiveness', 'Evidence', 'Status', 'Gaps'], rows)}`;
  }
  if (sub === 'control-assurance') {
    const rows = scenarioFilter(s.controls).map((c) => {
      const ca = getControlAssurance(s, c.id);
      return `<tr><td><a href="#/control/${esc(c.id)}">${esc(c.id)}</a></td><td>${esc((c.obligationIds || []).join(', '))}</td>
        <td>${esc(c.owner)}</td><td>${badge(ca?.assuranceLabel)}</td><td>${ca?.latestTest ? `<a href="#/control-test/${esc(ca.latestTest.id)}">${esc(ca.latestTest.result)}</a>` : '—'}</td>
        <td>${formatDate(c.nextReviewDate)}</td></tr>`;
    });
    return `${pageHeader('Control Assurance', 'Derived from control tests and findings')} ${dataTable(['Control', 'Obligations', 'Owner', 'Assurance', 'Latest test', 'Next review'], rows)}`;
  }
  if (sub === 'evidence-assurance') {
    const rows = scenarioFilter(s.evidence).map((e) => {
      const q = getEvidenceQuality(s, e);
      return `<tr><td><a href="#/evidence/${esc(e.id)}">${esc(e.id)}</a></td><td>${esc(e.controlId || e.obligationId || '—')}</td>
        <td>${badge(getEvidenceAssuranceStatus(e))}</td><td>${badge(q.status)}</td><td>${formatDate(e.reviewDueDate)}</td>
        <td>${formatDate(e.expiryDate)}</td><td>${badge(getEvidenceAgeing(e))}</td></tr>`;
    });
    return `${pageHeader('Evidence Assurance', 'Quality, ageing and review status')} ${dataTable(['Evidence', 'Linked', 'Review status', 'Quality', 'Review due', 'Expiry', 'Ageing'], rows)}`;
  }
  if (sub === 'findings') {
    const rows = (s.assuranceFindings || [])
      .filter((f) => s.scenarioId === 'all' || s.changes.find((c) => c.id === f.changeId)?.scenario === s.scenarioId)
      .map(
        (f) => `<tr><td><a href="#/finding/${esc(f.id)}">${esc(f.id)}</a></td><td>${badge(f.severity)}</td>
          <td>${esc(f.category)}</td><td>${badge(f.status)}</td><td>${personName(s, f.ownerId)}</td><td>${formatDate(f.dueDate)}</td></tr>`
      );
    return `${pageHeader('Assurance Findings', 'Remediation and validation')} ${dataTable(['ID', 'Severity', 'Category', 'Status', 'Owner', 'Due'], rows)}`;
  }
  if (sub === 'management-attestations') {
    const rows = (s.managementAttestations || []).map(
      (a) => `<tr><td><a href="#/management-attestation/${esc(a.id)}">${esc(a.id)}</a></td><td>${esc(a.scope)}</td>
        <td>${esc(a.period)}</td><td>${personName(s, a.attestorId)}</td><td>${badge(a.status)}</td><td>${esc(a.qualification)}</td></tr>`
    );
    return `${pageHeader('Management Attestation Report', 'Periodic management assurance')} ${dataTable(['ID', 'Scope', 'Period', 'Attestor', 'Status', 'Qualification'], rows)}`;
  }
  if (sub === 'assurance-opinions') {
    const rows = filterAssuranceReviews(s, s.scenarioId)
      .filter((r) => r.reviewStatus === 'Complete')
      .map(
        (r) => `<tr><td><a href="#/assurance/${esc(r.id)}">${esc(r.id)}</a></td><td>${esc(r.changeId || r.entityId)}</td>
          <td>${esc(r.assuranceLine)}</td><td>${ratingLabel(r.assuranceRating)}</td><td>${badge(r.residualConcern)}</td>
          <td>${personName(s, r.reviewerId)}</td><td>${formatDate(r.nextReviewDate)}</td></tr>`
      );
    return `${pageHeader('Assurance Opinion Report', 'Completed assurance reviews')} ${dataTable(['Review', 'Change', 'Line', 'Rating', 'Residual', 'Reviewer', 'Next review'], rows)}`;
  }
  if (sub === 'control-coverage') {
    const rows = scenarioFilter(s.obligations).flatMap((o) =>
      (o.controlIds || []).map((cid) => {
        const c = s.controls.find((x) => x.id === cid);
        const ca = getControlAssurance(s, cid);
        const ev = getEvidenceCoverage(s, 'Control', cid);
        return `<tr><td>${esc(o.id)}</td><td>${esc(cid)}</td><td>${badge(c?.effectivenessStatus || c?.effectiveness)}</td>
          <td>${badge(ca?.assuranceLabel)}</td><td>${ev.accepted.length}/${ev.required.length || ev.available.length} accepted</td>
          <td>${(s.assuranceFindings || []).filter((f) => f.entityId === cid && f.status !== 'Closed').length} open</td></tr>`;
      })
    );
    return `${pageHeader('Control Coverage Table', 'Obligation → Control → Effectiveness → Evidence → Findings')}
      ${dataTable(['Obligation', 'Control', 'Effectiveness', 'Control assurance', 'Evidence', 'Findings'], rows)}`;
  }
  return viewAssuranceDashboard();
}

export function renderEvidenceAssurancePanel(evidenceId) {
  const s = getState();
  const e = getEvidence(evidenceId);
  if (!e) return '';
  const q = getEvidenceQuality(s, e);
  const reviews = (e.linkedAssuranceReviewIds || []).map((id) => getAssuranceReview(s, id)).filter(Boolean);
  return `<section class="ri-panel"><h3>Evidence assurance</h3>
    <p>Quality: ${badge(q.status)} · Ageing: ${badge(getEvidenceAgeing(e))}</p>
    <ul>${Object.entries(q.dimensions).map(([k, v]) => `<li>${esc(k)}: ${esc(v)}</li>`).join('')}</ul>
    ${reviews.length ? `<p>Linked reviews: ${reviews.map((r) => `<a href="#/assurance/${esc(r.id)}">${esc(r.id)}</a>`).join(', ')}</p>` : ''}
  </section>`;
}

export function renderControlAssurancePanel(controlId) {
  const ca = getControlAssurance(getState(), controlId);
  if (!ca) return '';
  return `<section class="ri-panel"><h3>Control assurance</h3>
    <p>Derived control assurance: ${badge(ca.assuranceLabel)}</p>
    ${ca.latestTest ? `<p>Latest test: <a href="#/control-test/${esc(ca.latestTest.id)}">${esc(ca.latestTest.id)}</a> — ${badge(ca.latestTest.result)}</p>` : ''}
    <p>Next test / review: ${formatDate(ca.nextTestDate)}</p>
  </section>`;
}
