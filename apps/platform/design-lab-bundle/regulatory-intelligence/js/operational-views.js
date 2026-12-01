import {
  getState,
  scenarioFilter,
  getPublication,
  getViewPublications,
  getDemoUser,
  buildWorkQueue,
  buildNotifications,
  pipelineCounts,
  personName,
  getViewChanges,
  getViewOperationalAlerts,
  getConnectedOperationsNotes,
} from './store.js';
import { connectedCatalogueBanner, getConnectedAssigneeLabel } from './platform/connected-catalogue.js';
import { isConnectedBackendActive, isConnectedChangeWritesEnabled } from './platform/connected-mode.js';
import { guardConnectedDemoSubroute } from './platform/connected-route-guard.js';
import { connectedReadOnlyOperationsBanner, renderConnectedOperationalAlertsTable } from './platform/connected-operations-ui.js';
import { connectedIntakeRowCells, connectedWorkModeBanner } from './platform/connected-display.js';
import { connectedIntakeTriageEnabled } from './platform/connected-intake-writes.js';
import { renderConnectedMyTasksShell } from './platform/connected-my-tasks.js';
import { getConnectedNotifications } from './platform/connected-notifications.js';
import {
  filterNotificationsClient,
  getAttentionCentreQuery,
  renderAttentionCentreControls,
} from './platform/notification-attention.js';
import {
  connectedReadOnlyGovernanceBanner,
  renderConnectedGovernanceMetrics,
} from './platform/connected-governance-ui.js';
import {
  fetchConnectedExecutiveReport,
  renderConnectedExecutiveReport,
  renderConnectedReportingPeriodSelector,
} from './platform/connected-reporting.js';
import { getConnectedGovernanceMetrics } from './store.js';
import { orgFactorBullets, relatedForPublication } from './seed-operational.js';
import { isIntakeCandidate, slaStatus, slaBadgeClass, teamMemberIds } from './workflow-helpers.js';
import { governanceMetrics, getClosureReadiness } from './governance-helpers.js';
import { getAIOversightMetrics, getAnalysesRequiringReanalysis, getHumanReviewStatus } from './ai-governance-helpers.js';
import {
  esc,
  badge,
  pageHeader,
  attentionItem,
  sectionHeader,
  dataTable,
  aiRecommendation,
  aiProvenancePanel,
  formatDate,
  formatDateTime,
  linkRecord,
  entityHero,
  notFoundState,
} from './components.js';
import {
  tplPageHead,
  tplToolbar,
  tplSelectNative,
  tplBtn,
  tplSettingsGrid,
  tplReviewPage,
  tplEnterpriseRegisterPage,
  tplSearch,
  tplBadge,
  tplRegisterDetailAside,
  tplSummaryCards,
  tplWorkspace,
  tplTableShell,
  tplPagination,
  tplEmpty,
  tplAdministrationPage,
} from './design-system/ops-layouts.js';

export function viewIntakeList() {
  const s = getState();
  const connected = isConnectedBackendActive(s);
  let pubs = getViewPublications().filter(isIntakeCandidate);
  pubs = pubs.sort((a, b) => {
    const da = b.display?.detectedAt || b.detectedAt || '';
    const db = a.display?.detectedAt || a.detectedAt || '';
    return String(da).localeCompare(String(db));
  });

  const rows = pubs.map((p) => {
    if (connected) {
      const c = connectedIntakeRowCells(p);
      if (!c) {
        return `<tr data-intake-row><td colspan="15" class="ri-muted">Missing display mapping for ${esc(p.id)}</td></tr>`;
      }
      const search = `${p.title} ${c.reference} ${c.topic}`;
      return `<tr data-intake-row data-regulator="${esc(p.regulator)}" data-topic="${esc(c.topic)}" data-status="${esc(c.triage)}" data-priority="${esc(c.aiPriority)}" data-type="${esc(c.publicationType)}" data-search="${esc(search)}">
      <td>${badge(p.regulator)}</td>
      <td class="ri-table__title"><a class="ri-table__title-link ri-link-title" href="#/intake/${p.id}">${esc(p.title)}</a><span class="ri-mono ri-table__ref">${esc(c.reference)}</span>${c.fixtureNote || ''}</td>
      <td class="ri-mono">${esc(c.reference)}</td>
      <td>${esc(c.publicationType)}</td>
      <td>${c.published}</td>
      <td>${c.detected}</td>
      <td>${esc(c.topic)}</td>
      <td>UK</td>
      <td>${esc(c.aiRelevance)}</td>
      <td>${esc(c.aiPriority)}</td>
      <td>${esc(c.classification)}</td>
      <td>${esc(c.businessAreas)}</td>
      <td>${esc(c.triage)}</td>
      <td>${esc(c.reviewer)}</td>
      <td>${esc(c.sla)}</td>
    </tr>`;
    }
    const sla = slaStatus(p.triageSlaDue, p.triageStatus === 'Accepted' || p.intakeAccepted);
    const inWorkflow = p.intakeAccepted ? '<span class="ri-muted">In RI workflow</span>' : '';
    return `<tr data-intake-row data-regulator="${esc(p.regulator)}" data-topic="${esc(p.topic)}" data-status="${esc(p.triageStatus)}" data-priority="${esc(p.aiPriority || p.priority)}" data-reviewer="${esc(p.assignedReviewerId || '')}" data-type="${esc(p.publicationType)}" data-search="${esc(`${p.title} ${p.reference} ${p.topic}`)}">
      <td>${badge(p.regulator)}</td>
      <td class="ri-table__title"><a class="ri-table__title-link ri-link-title" href="#/intake/${p.id}">${esc(p.title)}</a><span class="ri-mono ri-table__ref">${esc(p.reference)}</span> ${inWorkflow}</td>
      <td class="ri-mono">${esc(p.reference)}</td>
      <td>${esc(p.publicationType)}</td>
      <td>${formatDate(p.publishedDate)}</td>
      <td>${p.detectedAt ? formatDateTime(p.detectedAt) : '—'}</td>
      <td>${esc(p.topic)}</td>
      <td>UK</td>
      <td>${p.aiRelevanceScore ?? '—'}%</td>
      <td>${badge(p.aiPriority || p.priority)}</td>
      <td>${esc(p.aiClassification || p.topic)}</td>
      <td>${(p.affectedTopics || []).slice(0, 2).join(', ') || esc((s.orgProfile?.businessLines || []).slice(0, 2).join(', '))}</td>
      <td>${badge(p.triageStatus)}</td>
      <td>${esc(personName(s, p.assignedReviewerId) || '—')}</td>
      <td><span class="ri-badge ri-badge--${slaBadgeClass(sla)}">${esc(sla)}</span> ${formatDate(p.triageSlaDue)}</td>
    </tr>`;
  });

  const first = pubs[0];
  const aside = first
    ? tplRegisterDetailAside({
        title: first.title,
        idLabel: { href: `#/intake/${first.id}`, text: `${first.reference || first.id} · ${first.regulator || '—'}` },
        metaHtml: tplBadge(String(first.triageStatus || 'new').toLowerCase().replace(/\s+/g, '-'), first.triageStatus || 'New'),
        bodyHtml: `<p>${esc(first.topic || first.publicationType || 'Intake candidate')}. Open the intake record for AI analysis, assignment and triage controls.</p>`,
        actionsHtml: `<a class="ri-ds-btn ri-ds-btn--primary" href="#/intake/${first.id}">Open intake</a>`,
      })
    : `<h3 class="ri-ds-panel__title">Intake detail</h3>${tplEmpty({ title: 'No intake item selected' })}`;
  return tplReviewPage({
    title: 'Regulatory Intake',
    desc: connected
      ? 'Dual-pane intake review with filters, triage status and record detail · connected read-only.'
      : 'Dual-pane intake review with filters, triage status and record detail.',
    demo: !connected,
    banners: connected ? connectedCatalogueBanner(s) : '',
    summaryItems: [
      ['Candidates', String(pubs.length)],
      ['High priority', String(pubs.filter((p) => (p.aiPriority || p.priority) === 'High').length)],
      ['Review required', String(pubs.filter((p) => /review/i.test(p.triageStatus || '')).length)],
      ['Accepted', String(pubs.filter((p) => p.intakeAccepted || p.triageStatus === 'Accepted').length)],
    ],
    toolbar: `${tplSearch({ id: 'intake-search', placeholder: 'Search title, reference, topic…', ariaLabel: 'Search intake', compact: true, attrs: 'data-intake-filter="search"' })}
      <select class="ri-ds-select" data-intake-filter="regulator"><option value="">All regulators</option><option>FCA</option><option>PRA</option></select>
      <select class="ri-ds-select" data-intake-filter="status"><option value="">All triage status</option>
        ${['New', 'AI Analysed', 'Review Required', 'Assigned', 'In Review', 'Accepted', 'Not Relevant', 'Escalated'].map((x) => `<option>${x}</option>`).join('')}
      </select>
      <select class="ri-ds-select" data-intake-filter="priority"><option value="">All priority</option><option>High</option><option>Medium</option><option>Low</option></select>
      <select class="ri-ds-select" data-intake-filter="type"><option value="">All types</option><option>Policy Statement</option><option>Consultation Paper</option><option>Supervisory Statement</option><option>Letter</option></select>`,
    primaryHtml: rows.length
      ? tplTableShell({
          thead: `<tr><th>Regulator</th><th>Title</th><th>Ref</th><th>Type</th><th>Published</th><th>Detected</th><th>Topic</th><th>Jurisdiction</th><th>AI relevance</th><th>AI priority</th><th>Classification</th><th>Business areas</th><th>Triage</th><th>Reviewer</th><th>SLA / due</th></tr>`,
          tbody: rows.join(''),
          pagination: tplPagination({ meta: `Showing 1–${rows.length} of ${rows.length} intake items` }),
        })
      : tplEmpty({ title: 'No intake items for this scenario' }),
    asideHtml: aside,
  });
}

export function viewIntakeDetail(pubId) {
  const p = getPublication(pubId);
  if (!p) return notFoundState('Publication', pubId);
  const s = getState();
  const connected = isConnectedBackendActive(s);
  const detail = p._detail;
  const analysis = connected ? null : s.publicationAnalysis?.[pubId];
  const related = connected
    ? []
    : (s.relatedPublications || []).filter((r) => r.fromId === pubId || r.toId === pubId);
  const orgFactors = connected ? [] : orgFactorBullets(s.orgProfile || {});
  const otherPub = (id) => {
    if (connected) return getViewPublications().find((x) => x.id === id);
    return getPublication(id);
  };

  const relRows = related.map((r) => {
    const targetId = r.fromId === pubId ? r.toId : r.fromId;
    const tp = otherPub(targetId);
    return `<tr>
      <td><a href="#/intake/${targetId}">${esc(targetId)}</a></td>
      <td>${tp ? esc(tp.title) : '—'}</td>
      <td>${tp ? badge(tp.regulator) : '—'}</td>
      <td>${esc(r.relationshipType)}</td>
      <td>${r.similarityScore}%</td>
      <td>${esc(r.reason)} <button type="button" class="ri-why-btn" data-rel-why="${esc(r.reason)}">Why?</button></td>
      <td>${formatDate(r.date)}</td>
    </tr>`;
  });

  const d = p.display;
  const heroMeta = connected && d
    ? [
        { label: 'Regulator', value: p.regulator, badge: true },
        { label: 'Reference', value: d.reference, mono: true },
        { label: 'Triage', value: d.triage, badge: true },
        { label: 'AI relevance', value: d.aiRelevance, mono: true },
        { label: 'Priority', value: d.aiPriority, badge: true },
        { label: 'Classification', value: d.classification, badge: true },
        { label: 'Detected', value: d.detectedAt ? formatDateTime(d.detectedAt) : '—' },
      ]
    : [
        { label: 'Regulator', value: p.regulator, badge: true },
        { label: 'Reference', value: p.reference, mono: true },
        { label: 'Triage', value: p.triageStatus, badge: true },
        { label: 'AI relevance', value: p.aiRelevanceScore != null ? `${p.aiRelevanceScore}%` : '—', mono: true },
        { label: 'Priority', value: p.aiPriority || p.priority, badge: true },
        { label: 'Reviewer', value: personName(s, p.assignedReviewerId) || 'Unassigned' },
        { label: 'SLA due', value: formatDate(p.triageSlaDue) },
      ];

  return `${entityHero(p.id, p.title, heroMeta, [
      { label: 'Regulatory Intelligence', href: '#/dashboard' },
      { label: 'Intake', href: '#/intake' },
      { label: p.id },
    ])}
    ${p.intakeAccepted ? '<p class="ri-muted">Accepted into regulatory change workflow</p>' : ''}

    <section class="ri-subsection"><h2>Detection</h2>
      <dl class="ri-dl">
        <dt>Detected</dt><dd>${connected && d ? (d.detectedAt ? formatDateTime(d.detectedAt) : '—') : p.detectedAt ? formatDateTime(p.detectedAt) : '—'}</dd>
        <dt>Source</dt><dd>${esc(p.sourceLabel || (connected ? '—' : 'Mock connector'))}</dd>
        <dt>Regulator</dt><dd>${esc(p.regulator)}</dd>
        <dt>Reference</dt><dd>${esc(connected && d ? d.reference : p.reference)}</dd>
        <dt>URL</dt><dd>${p.sourceUrl ? `<a href="${esc(p.sourceUrl)}" target="_blank" rel="noopener noreferrer">Canonical source</a>` : '—'}</dd>
        ${connected && detail?.versions?.length ? `<dt>Ingestion versions</dt><dd>${detail.versions.length} stored version(s)</dd>` : ''}
        ${connected && detail?.sourceMeta ? `<dt>Source verification</dt><dd>${esc(detail.sourceMeta.verification_status || '—')} · ${esc(detail.sourceMeta.production_status || '')}</dd>` : ''}
        <dt>Type</dt><dd>${esc(connected && d ? d.publicationType : p.publicationType)}</dd>
        <dt>Jurisdiction</dt><dd>${esc(p.jurisdiction || 'UK')}</dd>
        ${connected && d ? `<dt>Data origin</dt><dd>${esc(d.dataOriginLabel)} · ${esc(d.catalogueKind)}</dd>` : ''}
      </dl>
    </section>

    <section class="ri-subsection"><h2>${connected ? 'Applicability (persisted)' : 'AI classification'}</h2>
      ${
        connected && d
          ? `<p class="ri-muted">No AI intake analysis in connected mode unless persisted in RI AI tables.</p>
      <dl class="ri-dl">
        <dt>Classification</dt><dd>${esc(d.classification)}</dd>
        <dt>AI relevance</dt><dd>${esc(d.aiRelevance)}</dd>
        <dt>Priority (materiality)</dt><dd>${esc(d.aiPriority)}</dd>
        <dt>Business areas</dt><dd>${esc(d.businessAreas)}</dd>
      </dl>`
          : `${aiRecommendation({
        recommendation: p.applicabilityRecommendation,
        confidence: p.aiRelevanceScore ?? p.applicabilityConfidence,
        reasoning: analysis?.reasoning || p.aiSummary,
        citation: analysis?.citation,
        pubId: p.id,
        sectionSlug: analysis?.citationSection,
      })}
      <dl class="ri-dl">
        <dt>Topic / scenario</dt><dd>${esc(p.aiClassification || p.topic)} · ${esc(p.scenario)}</dd>
        <dt>Business lines</dt><dd>${(analysis?.whoAffected?.businessLines || s.orgProfile?.businessLines || []).join(', ')}</dd>
        <dt>Legal entities</dt><dd>${(analysis?.whoAffected?.entities || s.orgProfile?.legalEntities || []).join(', ')}</dd>
        <dt>Products</dt><dd>${(analysis?.whoAffected?.products || s.orgProfile?.products || []).slice(0, 4).join(', ')}</dd>
        <dt>Customer types</dt><dd>${(analysis?.whoAffected?.customerTypes || s.orgProfile?.customerTypes || []).join(', ')}</dd>
        <dt>Functions</dt><dd>${(analysis?.whoAffected?.functions || s.orgProfile?.functions || []).slice(0, 5).join(', ')}</dd>
        <dt>Priority recommendation</dt><dd>${badge(p.aiPriority || p.priority)}</dd>
      </dl>
      <div class="ri-ai-box__why" data-why-panel>
        <p class="ri-muted"><strong>Why is this publication considered high relevance? (DEMO)</strong></p>
        <ul>${orgFactors.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
      </div>
      ${aiProvenancePanel(analysis?.aiGovernance || { generatedAt: p.aiGeneratedAt, humanReviewStatus: p.aiHumanReviewStatus }, orgFactors)}`
      }
    </section>

    <section class="ri-subsection"><h2>Possible related publications</h2>
      <p class="ri-muted">${connected ? 'Related-publication graph unavailable in connected read-only mode.' : 'AI-assisted duplicate / related-document detection (DEMO — not live FCA matching).'}</p>
      ${dataTable(['ID', 'Title', 'Regulator', 'Relationship', 'Similarity', 'Reason', 'Date'], relRows, 'No related publications in seed')}
    </section>

    <section class="ri-subsection" data-intake-pub="${esc(pubId)}"><h2>Triage decision</h2>
      ${connected && !connectedIntakeTriageEnabled(s) ? '<p class="ri-muted">Enable connected writes on the platform server to persist triage decisions.</p>' : ''}
      ${connected && connectedIntakeTriageEnabled(s) ? connectedWorkModeBanner(s) : ''}
      <div class="ri-form__actions"${connected && !connectedIntakeTriageEnabled(s) ? ' hidden' : connected ? '' : ''}>
        <button type="button" class="ri-btn ri-btn--primary" data-triage="accept" ${connected ? 'data-connected-triage="1"' : ''}>Accept for assessment</button>
        <button type="button" class="ri-btn ri-btn--ghost" data-triage="not-relevant" ${connected ? 'data-connected-triage="1"' : ''}>Mark not relevant</button>
        <button type="button" class="ri-btn ri-btn--ghost" data-triage="escalate" ${connected ? 'data-connected-triage="1"' : ''}>Escalate</button>
        <button type="button" class="ri-btn ri-btn--ghost" data-triage="request-review" ${connected ? 'data-connected-triage="1"' : ''}>Request additional review</button>
      </div>
      <div class="ri-form ri-form--inline" style="margin-top:12px"${connected && !connectedIntakeTriageEnabled(s) ? ' hidden' : ''}>
        <label>Assign reviewer (Clerk user id)
          <input type="text" id="intake-assignee" data-assign-select placeholder="user_…" value="" />
        </label>
        <button type="button" class="ri-btn ri-btn--sm ri-btn--primary" data-intake-assign ${connected ? 'data-connected-intake-assign="1"' : ''}>Assign reviewer</button>
      </div>
      ${
        connected && connectedIntakeTriageEnabled(s) && isConnectedChangeWritesEnabled(s)
          ? `<div class="ri-panel ri-panel--compact" style="margin-top:12px" data-connected-intake-create-change="${esc(pubId)}">
            <h3>Progress to regulatory change</h3>
            <p class="ri-muted">Register a tenant change linked to this publication after triage acceptance.</p>
            <label>Change title <input type="text" data-intake-change-title value="${esc(p.title || '')}" maxlength="500" /></label>
            <button type="button" class="ri-btn ri-btn--primary" data-connected-intake-create-change-submit>Register regulatory change</button>
          </div>`
          : ''
      }
      <p><a class="ri-btn ri-btn--ghost" href="#/publication/${p.id}">Open publication record</a></p>
    </section>`;
}

export function viewWorkQueue() {
  const s = getState();
  const connected = isConnectedBackendActive(s);
  if (connected) {
    return renderConnectedMyTasksShell();
  }
  const demo = getDemoUser();
  let items = buildWorkQueue(s, s.scenarioId);
  const demoTeam = demo?.teamId;
  const teammates = new Set(teamMemberIds(s, demoTeam));
  const rows = items.map((w) => {
    const onMyTeam = w.ownerId && teammates.has(w.ownerId);
    const isMyWork = w.ownerId === s.currentDemoUserId;
    const rowClass = w.slaStatus === 'Overdue' ? 'ri-row--danger' : w.slaStatus === 'Due Soon' ? 'ri-row--warn' : '';
    return `<tr class="${rowClass}" data-work-row data-owner="${esc(w.ownerId || '')}" data-team="${esc(w.assignedTeamId || '')}" data-status="${esc(w.status)}" data-priority="${esc(w.priority)}" data-entity="${esc(w.entityType)}" data-category="${esc(w.category || '')}" data-scenario="${esc(w.scenario)}" data-sla="${esc(w.slaStatus)}" data-view-my="${isMyWork ? '1' : '0'}" data-view-team="${onMyTeam ? '1' : '0'}">
    <td class="ri-table__title"><a class="ri-table__title-link ri-link-title" href="${workHref(w)}">${esc(w.title)}</a></td>
    <td>${esc(w.entityType)}</td>
    <td class="ri-mono"><a href="${workHref(w)}">${esc(w.id)}</a></td>
    <td>${esc(personName(s, w.ownerId))}</td>
    <td>${badge(w.priority)}</td>
    <td>${formatDate(w.dueDate)}</td>
    <td>${badge(w.status)}</td>
    <td>${w.daysRemaining != null ? (w.overdue ? `${Math.abs(w.daysRemaining)}d overdue` : `${w.daysRemaining}d`) : '—'}</td>
    <td>${esc(w.scenario)}</td>
    <td>${w.regulator ? badge(w.regulator) : '—'}</td>
  </tr>`;
  });

  const first = items[0];
  const detail = first
    ? tplRegisterDetailAside({
        title: first.title,
        idLabel: { href: workHref(first), text: `${first.entityType} · ${first.id}` },
        metaHtml: `${tplBadge(String(first.priority || 'med').toLowerCase(), first.priority || '—')}${tplBadge(String(first.status || 'open').toLowerCase().replace(/\s+/g, '-'), first.status || '—')}`,
        bodyHtml: `<p>Due ${formatDate(first.dueDate)} · Owner ${esc(personName(s, first.ownerId) || '—')}. Open the linked record to continue the workflow.</p>`,
        actionsHtml: `<a class="ri-ds-btn ri-ds-btn--primary" href="${workHref(first)}">Open work item</a>`,
      })
    : '';
  return tplEnterpriseRegisterPage({
    title: 'My Tasks',
    desc: `Assigned regulatory work · Demo persona: ${esc(demo?.name)} (${esc(demo?.title)}).`,
    demo: true,
    banners: `<p class="ri-muted">Personalised action inbox — distinct from the <a class="ri-ds-link" href="#/dashboard">Dashboard</a> overview and <a class="ri-ds-link" href="#/notifications">Attention Centre</a> alerts.</p>`,
    summaryItems: [
      ['Items', String(items.length)],
      ['Overdue', String(items.filter((w) => w.slaStatus === 'Overdue').length)],
      ['Due soon', String(items.filter((w) => w.slaStatus === 'Due Soon').length)],
      ['High priority', String(items.filter((w) => w.priority === 'High').length)],
    ],
    toolbar: `<select class="ri-ds-select" id="work-view"><option value="all">All</option><option value="my">My work</option><option value="my-team">My team</option><option value="overdue">Overdue</option><option value="due-soon">Due this week</option><option value="approval">Awaiting approval</option><option value="governance">Governance</option><option value="assurance">Assurance</option><option value="findings">Findings</option><option value="validation">Validation</option><option value="attestations">Attestations</option><option value="exceptions">Exceptions</option></select>
      <select class="ri-ds-select" data-work-filter="entity"><option value="">All entity types</option>
        ${['Publication', 'Regulatory Change', 'Impact Assessment', 'Obligation', 'Action', 'Evidence', 'Governance Approval', 'Attestation', 'Governance Exception', 'AI Analysis', 'Assurance Review', 'Assurance Finding', 'Finding Validation', 'Management Attestation', 'Board Pack Review'].map((e) => `<option>${e}</option>`).join('')}
      </select>
      <select class="ri-ds-select" data-work-filter="priority"><option value="">All priority</option><option>High</option><option>Medium</option></select>`,
    thead: `<tr><th>Item</th><th>Type</th><th>ID</th><th>Owner</th><th>Priority</th><th>Due</th><th>Status</th><th>SLA</th><th>Scenario</th><th>Regulator</th></tr>`,
    tbody: rows.join(''),
    emptyTitle: 'No work items',
    detailHtml: detail,
    paginationMeta: `Showing 1–${rows.length} of ${rows.length} work items`,
  });
}

function workHref(w) {
  const m = {
    Publication: `intake/${w.id}`,
    'Regulatory Change': `change/${w.id}`,
    'Impact Assessment': `assessment/${w.id}`,
    Obligation: `obligation/${w.id}`,
    Action: `action/${w.id}`,
    Evidence: `evidence/${w.id}`,
    'Governance Approval': `approval/${w.id}`,
    Attestation: `attestation/${w.id}`,
    'Governance Exception': `exception/${w.id}`,
    'AI Analysis': `ai-analysis/${w.id}`,
    'Assurance Review': `assurance/${w.id}`,
    'Assurance Finding': `finding/${w.id}`,
    'Finding Validation': `finding/${w.id}`,
    'Management Attestation': `management-attestation/${w.id}`,
    'Board Pack Review': `board-pack/${w.id}`,
  };
  return `#/${m[w.entityType] || 'dashboard'}`;
}

function notificationTableRows(notes) {
  return notes.map(
      (n) => `<tr class="ri-note-row${n.read ? ' is-read' : ''}" data-note-id="${esc(n.id)}">
      <td>${badge(n.severity)}</td>
      <td>${esc(n.type)}</td>
      <td>${esc(n.entityType)} ${esc(n.entityId)}</td>
      <td>${formatDate(n.at)}</td>
      <td>${esc(n.message)}</td>
      <td><a href="${esc(n.href)}" data-note-link="${esc(n.id)}">Open</a></td>
      <td>${n.read ? 'Read' : `<button type="button" class="ri-btn ri-btn--sm ri-btn--ghost" data-mark-read="${esc(n.id)}" data-connected-mark-read="1">Mark read</button>`}</td>
    </tr>`,
  );
}

export function viewNotifications() {
  const s = getState();
  const query = getAttentionCentreQuery(s);
  if (isConnectedBackendActive(s)) {
    const notes = getConnectedNotifications(s);
    const meta = s.connectedCatalogue?.notificationsMeta || {};
    const alerts = getViewOperationalAlerts();
    const rows = notificationTableRows(notes);
  const emptyMessage = query.q?.trim()
    ? 'No notifications match your search and filters.'
    : 'No tenant notifications yet';
    return `${pageHeader({
      eyebrow: 'ATTENTION CENTRE',
      title: 'Exceptions, escalations and deadlines',
      subtitle: 'Tenant in-app notifications · external delivery disabled',
      actions: `<a class="ri-btn ri-btn--ghost" href="#/work">My Tasks</a>`,
    })}
      ${connectedCatalogueBanner(s)}
      ${connectedReadOnlyOperationsBanner()}
      ${renderAttentionCentreControls(query, { totalMatching: meta.totalMatching })}
      ${sectionHeader('NOTIFICATIONS', 'Tenant register', '')}
      ${dataTable(['Severity', 'Type', 'Entity', 'Date', 'Message', 'Link', 'State'], rows, emptyMessage)}
      <section class="ri-panel"><h2>Operational alerts</h2>
        ${renderConnectedOperationalAlertsTable(alerts)}
      </section>`;
  }
  const notes = buildNotifications(s, s.scenarioId);
  const filtered = filterNotificationsClient(notes, query);
  const highlights = notes
    .filter((n) => !n.read && (n.severity === 'High' || n.severity === 'Critical'))
    .slice(0, 4)
    .map((n) =>
      attentionItem({
        severity: n.severity,
        title: n.message,
        context: `${n.type} · ${n.entityType} ${n.entityId}`,
        owner: personName(s, n.ownerId) || '—',
        age: formatDate(n.at),
        href: n.href,
        nextAction: `<a href="${esc(n.href)}">Open record</a>`,
      })
    )
    .join('');
  const rows = notificationTableRows(filtered.notifications).map((html) =>
    html.replace('data-connected-mark-read="1"', ''),
  );
  const demoEmpty = query.q?.trim()
    ? 'No notifications match your search and filters.'
    : 'No notifications for this scenario';
  const first = filtered.notifications[0];
  const detail = first
    ? tplRegisterDetailAside({
        title: first.message,
        idLabel: { href: first.href || '#/notifications', text: `${first.type} · ${first.entityType} ${first.entityId}` },
        metaHtml: tplBadge(String(first.severity || 'med').toLowerCase(), first.severity || '—'),
        bodyHtml: `<p>Raised ${formatDate(first.at)}. Open the linked record to resolve the exception or deadline.</p>`,
        actionsHtml: `<a class="ri-ds-btn ri-ds-btn--primary" href="${esc(first.href || '#/work')}">Open linked record</a>`,
      })
    : '';
  return tplEnterpriseRegisterPage({
    title: 'Exceptions, escalations and deadlines',
    desc: 'Exception-driven notifications — not a general work list.',
    demo: true,
    banners: `${highlights ? `<div class="ri-attention-stack">${highlights}</div>` : ''}
      ${renderAttentionCentreControls(query, { totalMatching: filtered.totalMatching })}
      <p><a class="ri-ds-btn ri-ds-btn--secondary" href="#/work">Work queue</a></p>`,
    summaryItems: [
      ['Matching', String(filtered.totalMatching ?? rows.length)],
      ['Unread high', String(notes.filter((n) => !n.read && (n.severity === 'High' || n.severity === 'Critical')).length)],
      ['Types', String(new Set(notes.map((n) => n.type).filter(Boolean)).size)],
      ['Mode', 'Presentation'],
    ],
    toolbar: tplSearch({ id: 'notifications-search', placeholder: 'Search notifications…', ariaLabel: 'Search notifications', compact: true }),
    thead: `<tr><th>Severity</th><th>Type</th><th>Entity</th><th>Date</th><th>Message</th><th>Link</th><th>State</th></tr>`,
    tbody: rows.join(''),
    emptyTitle: demoEmpty,
    detailHtml: detail,
    paginationMeta: `Showing 1–${rows.length} of ${rows.length} notifications`,
  });
}

export function viewReportsRiskControls() {
  const s = getState();
  if (isConnectedBackendActive(s)) {
    return `${pageHeader('Risk & Controls report', 'Operational exposure, assurance and remediation')}
      ${connectedCatalogueBanner(s)}
      <div data-connected-risk-controls-report-load class="ri-muted">Loading tenant risk &amp; controls metrics…</div>
      <p><a href="#/reports">← All reports</a></p>`;
  }
  return `${pageHeader('Risk & Controls report', 'Connect to staging to load tenant operational metrics')}
    <p class="ri-muted">Standalone Risk &amp; Controls reporting uses live organisation data only.</p>`;
}

export function viewReportsExecutive() {
  const s = getState();
  if (isConnectedBackendActive(s)) {
    return `${pageHeader('Executive Summary', 'Connected tenant reporting')}
      ${connectedCatalogueBanner(s)}
      ${connectedReadOnlyGovernanceBanner(s)}
      ${renderConnectedReportingPeriodSelector()}
      <div data-connected-executive-report-load class="ri-muted">Loading executive metrics…</div>`;
  }
  const pipe = pipelineCounts(s, s.scenarioId);
  const pubs = scenarioFilter(s.publications);
  const highMat = scenarioFilter(s.changes).filter((c) => c.materiality === 'High' && c.status !== 'Complete');
  const overdueActs = scenarioFilter(s.actions).filter((a) => a.status === 'Overdue' || a.status !== 'Complete');
  const gov = governanceMetrics(s);
  const blockedClose = scenarioFilter(s.changes).filter((c) => c.materiality === 'High' && c.closureStatus !== 'Closed' && !getClosureReadiness(s, c.id).ready);
  return `${pageHeader('Executive Summary', 'Board and executive committee view — derived from live demo data (mock regulatory content)')}
    <p class="ri-muted">Answers: What regulatory changes matter? What is overdue? What needs executive attention? Where are evidence or implementation gaps?</p>
    <div class="ri-module-grid">
      <article class="ri-panel"><h3>Regulatory developments (period)</h3><p class="ri-module__value">${pubs.filter((p) => p.publishedDate >= '2026-07-01').length}</p><p class="ri-muted">Publications since Jul 2026 (scenario-filtered)</p></article>
      <article class="ri-panel"><h3>High-materiality changes</h3><p class="ri-module__value">${highMat.length}</p></article>
      <article class="ri-panel"><h3>Overdue actions</h3><p class="ri-module__value">${overdueActs.filter((a) => a.status === 'Overdue').length}</p></article>
      <article class="ri-panel"><h3>Pipeline — in triage</h3><p class="ri-module__value">${pipe.inTriage}</p></article>
    </div>
    <section class="ri-panel"><h3>Items awaiting executive decision</h3>
      <ul>${highMat.slice(0, 5).map((c) => `<li>${linkRecord('Regulatory Change', c.id, c.title)} — ${badge(c.status)}</li>`).join('') || '<li class="ri-muted">None</li>'}</ul>
    </section>
    <section class="ri-panel"><h3>Governance attention (executive)</h3>
      <ul>
        <li>High-materiality changes awaiting governance approval: <strong>${gov.pending}</strong></li>
        <li>Overdue governance decisions: <strong>${gov.overdue}</strong></li>
        <li>Control test failures: <strong>${gov.failedTests}</strong></li>
        <li>Expiring / open exceptions: <strong>${gov.exceptions}</strong></li>
        <li>Outstanding attestations: <strong>${gov.attDue}</strong></li>
        <li>Changes blocked from closure: <strong>${blockedClose.length}</strong>${blockedClose[0] ? ` (e.g. ${esc(blockedClose[0].id)})` : ''}</li>
      </ul>
      <p><a href="#/governance">Governance register</a></p>
    </section>
    <section class="ri-panel"><h3>AI governance (executive)</h3>
      <ul>
        <li>High-sensitivity use cases: <strong>${(s.aiUseCases || []).filter((u) => u.riskClassification?.includes('High')).length}</strong></li>
        <li>AI reviews outstanding: <strong>${(s.aiAnalyses || []).filter((a) => getHumanReviewStatus(s, a) === 'Review Required').length}</strong></li>
        <li>Grounding issues: <strong>${getAIOversightMetrics(s).unsupportedClaimCount + getAIOversightMetrics(s).sourceConflictCount}</strong></li>
        <li>Re-analysis required: <strong>${getAnalysesRequiringReanalysis(s).length}</strong></li>
      </ul>
      <p><a href="#/ai-governance">AI Governance register</a></p>
    </section>
    <section class="ri-panel"><h3>Upcoming effective dates (90d)</h3>
      <ul>${pubs.filter((p) => p.effectiveDate && p.effectiveDate <= '2027-01-06').slice(0, 6).map((p) => `<li><a href="#/publication/${p.id}">${formatDate(p.effectiveDate)} — ${esc(p.title)}</a></li>`).join('')}</ul>
    </section>
    <p><a href="#/reports">← All reports</a></p>`;
}

export function viewReportsExtended(sub) {
  const s = getState();
  if (isConnectedBackendActive(s)) {
    if (sub === 'governance') {
      return `${pageHeader('Governance & assurance report', 'Connected read-only')}
        ${connectedCatalogueBanner(s)}
        ${connectedReadOnlyGovernanceBanner()}
        ${renderConnectedGovernanceMetrics(getConnectedGovernanceMetrics())}
        <p class="ri-muted">Demo pipeline, exposure and closure matrices are hidden in connected mode. Use Governance register and Assurance dashboard for tenant records.</p>
        <p><a href="#/governance">Governance register</a> · <a href="#/assurance">Assurance dashboard</a> · <a href="#/reports">Executive summary</a></p>`;
    }
    return `${pageHeader('Report unavailable', 'Connected read-only — demonstration analytics only')}
      ${connectedCatalogueBanner(s)}
      <p class="ri-muted">Extended report “${esc(sub || 'default')}” uses Design Lab demonstration data and is not shown in connected mode.</p>
      <p><a href="#/reports">Executive summary (connected)</a> · <a href="#/reports/governance">Governance metrics (connected)</a></p>`;
  }
  const pipe = pipelineCounts(s, s.scenarioId);
  if (sub === 'pipeline') {
    return `${pageHeader('Regulatory Change Pipeline', 'Volume and stage of regulatory changes in the selected demo scenario')}<ul class="ri-stats-inline">
      <li>New <strong>${pipe.new}</strong></li><li>In Triage <strong>${pipe.inTriage}</strong></li>
      <li>Applicability <strong>${pipe.applicability}</strong></li><li>Impact Assessment <strong>${pipe.impact}</strong></li>
      <li>Implementation <strong>${pipe.implementation}</strong></li><li>Complete <strong>${pipe.complete}</strong></li></ul>`;
  }
  if (sub === 'exposure') {
    const byReg = {};
    scenarioFilter(s.changes).forEach((c) => {
      const pub = getPublication(c.publicationId);
      const r = pub?.regulator || 'Other';
      byReg[r] = (byReg[r] || 0) + 1;
    });
    return `${pageHeader('Regulatory Exposure', 'Regulatory changes by regulator — indicates concentration of supervisory activity')}<ul>${Object.entries(byReg).map(([k, v]) => `<li>${esc(k)}: <strong>${v}</strong> changes</li>`).join('')}</ul>`;
  }
  if (sub === 'implementation') {
    const obls = scenarioFilter(s.obligations);
    const acts = scenarioFilter(s.actions);
    const done = acts.filter((a) => a.status === 'Complete').length;
    return `${pageHeader('Implementation Progress', 'Obligation coverage and action completion in the selected scenario')}
      <p>Obligations: <strong>${obls.length}</strong> · Actions complete: <strong>${done}</strong> / ${acts.length}</p>
      <p>Overdue actions: <strong>${acts.filter((a) => a.status === 'Overdue').length}</strong></p>`;
  }
  if (sub === 'dates') {
    return `${pageHeader('Upcoming Regulatory Dates', 'DEMO')}<p><a href="#/calendar">Open calendar</a></p>`;
  }
  if (sub === 'governance') {
    const m = governanceMetrics(s);
    const chains = s.approvalChains || [];
    const returned = chains.filter((c) => c.status === 'Returned for Changes').length;
    return `${pageHeader('Governance & assurance', 'Approval status, exceptions, attestations and evidence assurance (derived)')}
      <h3>Approval status</h3><ul>
        <li>Pending: <strong>${m.pending}</strong></li><li>Overdue steps: <strong>${m.overdue}</strong></li><li>Returned: <strong>${returned}</strong></li></ul>
      <h3>Attestation status</h3><ul><li>Due: <strong>${m.attDue}</strong></li></ul>
      <h3>Evidence assurance</h3><ul><li>Expired: <strong>${m.expiredEv}</strong></li></ul>
      <h3>Control effectiveness</h3><ul>${['Effective', 'Partially Effective', 'Ineffective', 'Not Tested'].map((st) => {
        const n = scenarioFilter(s.controls).filter((c) => (c.effectivenessStatus || 'Not Tested') === st).length;
        return `<li>${esc(st)}: <strong>${n}</strong></li>`;
      }).join('')}</ul>
      <h3>Regulatory change closure</h3><ul>${scenarioFilter(s.changes).map((c) => {
        const r = getClosureReadiness(s, c.id);
        const label = c.closureStatus === 'Closed' ? 'Closed' : r.ready ? 'Ready to close' : 'Blocked';
        return `<li>${esc(c.id)}: <strong>${label}</strong></li>`;
      }).join('')}</ul>`;
  }
  if (sub === 'ai-oversight') {
    const ch = scenarioFilter(s.changes);
    const overridden = ch.filter((c) => c.aiGovernance?.humanReviewStatus === 'Human modified' || c.decisionMeta?.justification).length;
    const avg = Math.round(ch.reduce((a, c) => a + (c.applicabilityConfidence || 0), 0) / (ch.length || 1));
    return `${pageHeader('AI Recommendation Oversight', 'Human-in-the-loop governance — AI recommends; humans decide and justify')}
      <ul><li>Human-modified decisions: <strong>${overridden}</strong></li>
      <li>Review required: <strong>${ch.filter((c) => c.applicabilityDecision === 'Review Required').length}</strong></li>
      <li>Average confidence: <strong>${avg}%</strong></li></ul>`;
  }
  return viewReportsExecutive();
}

export function viewAdminOrganisation() {
  const blocked = guardConnectedDemoSubroute('Organisation profile', {
    subtitle: 'AI reasoning demo profile',
    links: '<p><a href="#/admin">Administration</a></p>',
  });
  if (blocked) return blocked;
  const p = getState().orgProfile;
  if (!p) return `${pageHeader('Organisation profile', '')}<p class="ri-muted">No profile.</p>`;
  const list = (items) =>
    items?.length ? `<ul>${items.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : '<p class="ri-muted">—</p>';
  return `<div data-tpl="administration-workspace">
    ${tplPageHead({
      kicker: 'Administration Workspace',
      title: 'Organisation Settings',
      desc: `Structured settings panels for organisation profile ${esc(p.version)} · DEMO profile for AI reasoning.`,
      demo: true,
    })}
    <p><a class="ri-ds-link ri-ds-link--nav" href="#/admin">← Administration</a></p>
    ${tplToolbar(`
      ${tplSelectNative({
        id: 'org-switcher-demo',
        label: 'Organisation',
        options: [{ value: 'demo', label: 'Presentation organisation profile' }],
        value: 'demo',
        attrs: 'disabled',
      })}
      ${tplBtn('Save changes', { variant: 'primary', attrs: 'disabled title="Profile edits unavailable in this mode"' })}
    `)}
    ${tplSettingsGrid(`
      <section class="ri-ds-panel">
        <h3 class="ri-ds-panel__title">Organisation profile</h3>
        <div class="ri-ds-form-grid">
          <div class="ri-ds-field"><span class="ri-ds-field__label">Legal entities</span>${list(p.legalEntities)}</div>
          <div class="ri-ds-field"><span class="ri-ds-field__label">Jurisdictions</span>${list(p.jurisdictions)}</div>
          <div class="ri-ds-field" style="grid-column:1/-1"><span class="ri-ds-field__label">Products</span>${list(p.products)}</div>
          <div class="ri-ds-field"><span class="ri-ds-field__label">Customer types</span>${list(p.customerTypes)}</div>
          <div class="ri-ds-field"><span class="ri-ds-field__label">Business lines</span>${list(p.businessLines)}</div>
        </div>
      </section>
      <section class="ri-ds-panel">
        <h3 class="ri-ds-panel__title">Roles &amp; status</h3>
        <div class="ri-ds-badge-row" style="margin-bottom:12px">
          <span class="ri-ds-badge ri-ds-badge--approved"><span class="ri-ds-badge__dot" aria-hidden="true"></span>Presentation profile</span>
          <span class="ri-ds-badge ri-ds-badge--progress"><span class="ri-ds-badge__dot" aria-hidden="true"></span>RI entitled</span>
        </div>
        <div class="ri-ds-field"><span class="ri-ds-field__label">Functions</span>${list(p.functions)}</div>
        <div class="ri-ds-field" style="margin-top:12px"><span class="ri-ds-field__label">Regulatory permissions</span>${list(p.permissions)}</div>
      </section>
      <section class="ri-ds-panel" style="grid-column:1/-1">
        <h3 class="ri-ds-panel__title">Organisation profile versions (AI)</h3>
        <div class="ri-ds-table-shell"><div class="ri-ds-table-wrap"><table class="ri-ds-table ri-ds-table--compact">
          <thead><tr><th>Version</th><th>Status</th><th>Change summary</th></tr></thead>
          <tbody>${(getState().organisationProfileVersions || [])
            .map(
              (v) =>
                `<tr><td><strong>${esc(v.id)}</strong></td><td>${badge(v.status)}</td><td>${esc(v.changeSummary)}</td></tr>`,
            )
            .join('')}</tbody>
        </table></div></div>
        <p class="ri-muted" style="margin-top:10px">Profile changes may trigger re-analysis recommendations for open regulatory work. Existing administration permissions remain enforced in connected mode.</p>
      </section>
    `)}
  </div>`;
}
