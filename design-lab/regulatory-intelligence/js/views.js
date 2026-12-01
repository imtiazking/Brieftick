import { summarizeObligationPortfolio, UI_LABEL_OPEN_OBLIGATIONS } from './ai/obligation-portfolio.js';
import { viewQaDashboard } from './platform/qa-dashboard.js';
import { peekButton } from './terminal-detail-modal.js';
import {
  getState,
  computeDashboardStats,
  getPublication,
  getAssessment,
  getObligation,
  getRisk,
  getControl,
  getPolicy,
  getAction,
  getEvidence,
  getChange,
  getDashboardTraceBlocks,
  scenarioFilter,
  getViewPublications,
  getViewChanges,
  getViewAuthorisedUatChanges,
  getViewUnverifiedAuditChanges,
  getConnectedChangeProvenance,
  getViewImpactAssessments,
  getViewAuthorisedUatImpacts,
  getViewObligations,
  getViewAuthorisedUatObligations,
  getViewRisks,
  getViewAuthorisedUatRisks,
  getViewControls,
  getViewAuthorisedUatControls,
  getViewPolicies,
  getViewEvidence,
  getViewAuthorisedUatEvidence,
  getViewActions,
  getViewAuthorisedUatActions,
  getViewFindings,
  getViewAssuranceReviews,
  getViewWorkflowEvents,
  getViewAiAnalysisRuns,
  getViewAuthorisedUatAiAnalysisRuns,
  getConnectedAiAnalysisProvenance,
  getConnectedOperationsMetrics,
  getViewIngestionRuns,
  getConnectedSourceMonitoringSummary,
  getConnectedSourceMonitoringNote,
  buildWorkQueue,
  getDemoUser,
  personName,
} from './store.js';
import { connectedCatalogueBanner, getConnectedCatalogue, getConnectedAssigneeLabel, isConnectedCatalogueReady } from './platform/connected-catalogue.js';
import { renderConnectedCalendarShell } from './platform/connected-calendar.js';
import { renderConnectedWatchlistsShell } from './platform/connected-watchlists.js';
import { renderConnectedConsultationsShell } from './platform/connected-consultations.js';
import { getConnectedDashboardMetrics } from './platform/connected-notifications.js';
import { renderTriageBoard, renderTriageScreen } from './platform/connected-triage.js';
import {
  isConnectedBackendActive,
  isConnectedChangeWritesEnabled,
  isConnectedPolicyWritesEnabled,
  isConnectedEvidenceWritesEnabled,
  isConnectedActionWritesEnabled,
  isConnectedModeIntent,
  isPresentationModeRequested,
} from './platform/connected-mode.js';
import {
  assertConnectedCatalogueReady,
  guardConnectedDemoSubroute,
  renderConnectedUnavailableView,
} from './platform/connected-route-guard.js';
import { renderConnectedApplicabilityView } from './platform/connected-applicability-panels.js';
import {
  renderConnectedImpactEditPanel,
  renderConnectedImpactWorkflowPanel,
} from './platform/connected-impact-panels.js';
import {
  renderConnectedObligationClassificationPanel,
  renderConnectedObligationEditPanel,
  renderConnectedObligationLinkPanel,
  renderConnectedObligationReviewPanel,
  renderConnectedObligationWorkflowPanel,
  renderConnectedObligationStage2ImpactPanel,
} from './platform/connected-obligation-panels.js';
import { renderConnectedComplianceLifecyclePanel } from './platform/connected-compliance-lifecycle-panel.js';
import {
  renderConnectedControlEditPanel,
  renderConnectedRiskEditPanel,
  renderConnectedRiskCreateBanner,
  renderConnectedControlCreateBanner,
  renderConnectedRiskLinkPanel,
  renderConnectedRiskWorkflowPanel,
  renderConnectedControlWorkflowPanel,
} from './platform/connected-risk-control-panels.js';
import {
  renderConnectedActionCreateBanner,
  renderConnectedActionEditPanel,
  renderConnectedActionWorkflowPanel,
} from './platform/connected-action-panels.js';
import {
  renderConnectedEvidenceCreatePanel,
  renderConnectedEvidenceUploadPanel,
  renderConnectedEvidenceVersionsPanel,
  renderConnectedEvidenceLinkPanel,
  renderConnectedEvidenceWorkflowPanel,
} from './platform/connected-evidence-panels.js';
import {
  renderConnectedPolicyCreatePanel,
  renderConnectedPolicyEditPanel,
} from './platform/connected-policy-panels.js';
import {
  boardPdfExportUrl,
  renderConnectedReportingPeriodSelector,
} from './platform/connected-reporting.js';
import {
  connectedReadOnlyGovernanceBanner,
  renderConnectedWorkflowEventsTable,
  connectedRegisterEmpty,
} from './platform/connected-governance-ui.js';
import {
  renderConnectedAuditLoadPanel,
} from './platform/connected-audit.js';
import {
  renderConnectedDashboardWorkLoadPlaceholder,
} from './platform/connected-tenant-work.js';
import {
  connectedReadOnlyOperationsBanner,
  renderConnectedOperationsMetrics,
  renderConnectedSourceMonitoringSummary,
} from './platform/connected-operations-ui.js';
import {
  renderDashboardConceptsExplorer,
  renderOperationalConcept1Dashboard,
} from './dashboard-concepts/index.js';
import { viewPublication } from './publication-views.js';
import { viewChange } from './change-views.js';
import {
  viewIntakeList,
  viewIntakeDetail,
  viewWorkQueue,
  viewNotifications,
  viewReportsExecutive,
  viewReportsRiskControls,
  viewReportsExtended,
  viewAdminOrganisation,
} from './operational-views.js';
import { viewAdminPlatform } from './platform-views.js';
import { viewDemo } from './demo-views.js';
import {
  viewIngestionMonitor,
  viewIngestionRun,
  viewIngestionItem,
  viewSourceDocument,
  viewChangeCandidate,
  viewAdminSources,
  viewLiveVerificationEvidence,
  renderDashboardIngestionSummary,
} from './ingestion-views.js';
import {
  viewGovernanceRegister,
  viewApprovalStep,
  viewAttestation,
  viewException,
  viewControlTest,
  renderDashboardGovernanceSummary,
  renderDashboardGovernanceSummaryConnected,
  renderAssessmentGovernance,
} from './governance-views.js';
import {
  viewAiGovernanceRegister,
  viewAiAnalysis,
  viewAiModel,
  viewAiUseCase,
  viewAiConfig,
  viewAiOversightReport,
  renderDashboardAiSummary,
} from './ai-governance-views.js';
import { viewAiOperations, viewAiExecutionDetail } from './ai-operations-views.js';
import { viewAdminClassificationPolicy, viewAdminHealth, viewAdminReadiness } from './admin-health-views.js';
import { viewAdminAi } from './admin-ai-views.js';
import { renderIaObligationPanel } from './ai-workflow-ui.js';
import { renderAskRiPage } from './ask-ri-ui.js';
import {
  viewAssuranceDashboard,
  viewAssuranceReview,
  viewFindingsList,
  viewFinding,
  viewManagementAttestation,
  viewAssurancePack,
  viewBoardReport,
  viewBoardPack,
  viewPeriodChanges,
  viewAssuranceReport,
  renderDashboardAssuranceSummary,
  renderObligationCoveragePanel,
  renderEvidenceAssurancePanel,
  renderControlAssurancePanel,
} from './assurance-views.js';
import { getEvidenceAssuranceStatus } from './governance-helpers.js';
import { isWithinForwardDateWindow, DEMO_TODAY } from './workflow-helpers.js';
import { SCENARIOS } from './seed-data.js';
import {
  esc,
  badge,
  aiRecommendation,
  traceChain,
  moduleCard,
  dataTable,
  pageHeader,
  detailTabs,
  formatDate,
  linkRecord,
  renderTraceSection,
  entityHero,
  notFoundState,
  formatDateTime,
  intelligenceLabel,
  sectionHeader,
  metric,
  emptyState,
} from './components.js';
import {
  tplPageHead,
  tplSummaryCards,
  tplSearch,
  tplToolbar,
  tplFilterChips,
  tplBadge,
  tplBtn,
  tplSelectNative,
  tplPagination,
  tplPubCard,
  tplPubGrid,
  tplTableShell,
  tplWorkspace,
  tplRegisterDetailAside,
  tplEmpty,
  tplSegment,
  tplPanel,
  tplStage,
  tplSettingsGrid,
  tplEnterpriseRegisterPage,
  tplAdministrationPage,
  tplIntelligenceOverviewPage,
  tplWorkflowPage,
  tplReviewPage,
} from './design-system/ops-layouts.js';
import { dsIcons } from './design-system/icons.js';
import {
  connectedLibraryRowCells,
  connectedWorkModeBanner,
  libraryPublicationSearchText,
} from './platform/connected-display.js';
import {
  viewLandscapeHome,
  viewSectorDetail,
  viewFrameworkDetail,
  viewRegulatorDetail,
  viewLandscapeGaps,
  viewLandscapeMatrix,
  viewLandscapePreferences,
  viewLandscapeSearch,
} from './landscape-views.js';
import { viewLegislationDetail, viewLegislationStaging } from './legislation-views.js';
import { viewTprPublication, viewTprStaging } from './tpr-views.js';
import { viewBaselPublication, viewBaselStaging, viewBaselUkImplementation } from './basel-views.js';
import { mySectorIds, publicationsForSector, changesForSector, obligationsForSector } from './landscape-helpers.js';

function renderDashboardMySectors(s) {
  if (!s.sectors?.length) return '';
  const ids = mySectorIds(s);
  const sectors = ids.map((id) => s.sectors.find((x) => x.id === id)).filter(Boolean);
  if (!sectors.length) return '';
  const pubCount = sectors.reduce((n, sec) => n + publicationsForSector(s, sec.id).length, 0);
  const chgCount = sectors.reduce((n, sec) => n + changesForSector(s, sec.id).length, 0);
  const oblCount = sectors.reduce((n, sec) => n + obligationsForSector(s, sec.id).length, 0);
  const links = sectors.map((sec) => `<a href="#/landscape/${sec.slug}">${esc(sec.name)}</a>`).join(' · ');
  return `
    <section class="ri-panel ri-dashboard-my-sectors">
      <h2>My sectors</h2>
      <p class="ri-muted">Prioritised landscape: ${links}</p>
      <p>Mapped publications <strong>${pubCount}</strong> · changes <strong>${chgCount}</strong> · obligations <strong>${oblCount}</strong>
        · <a href="#/landscape/gaps">Coverage gaps</a> · <a href="#/landscape/preferences">Edit</a></p>
    </section>`;
}

function renderDashboardMySectorsConnected(s) {
  return renderDashboardMySectors(s);
}

function renderConnectedCompactPanel(title, message, href, linkLabel) {
  return `<section class="ri-panel ri-panel--compact"><h2>${title}</h2>
    <p class="ri-muted">${message}</p>${href ? `<p><a href="${href}">${linkLabel}</a></p>` : ''}</section>`;
}

export function renderView(route) {
  const [path, ...rest] = route.replace(/^\//, '').split('/').filter(Boolean);
  const id = rest[0];
  switch (path || 'dashboard') {
    case 'change':
      return viewChange(id);
    case 'ask-ri':
      return viewAskRi();
    case 'dashboard-concepts':
      return renderDashboardConceptsExplorer(rest);
    case 'dashboard':
      return viewDashboard();
    case 'intake':
      return id ? viewIntakeDetail(id) : viewIntakeList();
    case 'work':
    case 'work-queue':
    case 'my-tasks':
      return viewWorkQueue();
    case 'notifications':
      return viewNotifications(id);
    case 'feed':
      return viewFeed();
    case 'horizon':
      if (rest[0] === 'watchlists') return viewWatchlists();
      if (rest[0] === 'consultations') return viewConsultationTracker();
      return viewHorizon();
    case 'library':
      return viewLibrary();
    case 'publication':
      return viewPublication(rest);
    case 'changes':
      return viewChangesRegister();
    case 'version':
      return viewVersion(id);
    case 'applicability':
      return viewApplicability(id);
    case 'assessments':
      return viewAssessments();
    case 'assessment':
      return viewAssessment(id);
    case 'obligations':
      return viewObligations();
    case 'obligation':
      return viewObligation(id);
    case 'risks':
      return viewRisks();
    case 'risk':
      return viewRisk(id);
    case 'controls':
      return viewControls();
    case 'control':
      return viewControl(id);
    case 'policies':
      return viewPolicies();
    case 'policy':
      return viewPolicy(id);
    case 'issues':
    case 'actions':
      return viewActions();
    case 'action':
      return viewAction(id);
    case 'evidence':
      return rest.length ? viewEvidenceDetail(id) : viewEvidenceList();
    case 'calendar':
      return viewCalendar();
    case 'reports':
      if (id === 'risk-controls') return viewReportsRiskControls();
      if (id === 'executive') return viewReportsExecutive();
      if (id === 'ai-oversight') return viewAiOversightReport();
      if (id === 'board') return viewBoardReport();
      if (id === 'period-changes') return viewPeriodChanges();
      if (
        id &&
        ['obligation-assurance', 'control-assurance', 'evidence-assurance', 'findings', 'management-attestations', 'assurance-opinions', 'control-coverage'].includes(
          id
        )
      ) {
        return viewAssuranceReport(id);
      }
      if (id) return viewReportsExtended(id);
      return viewReports();
    case 'board':
      return viewBoardReport();
    case 'assurance':
      return id ? viewAssuranceReview(id) : viewAssuranceDashboard();
    case 'triage':
      return renderTriageScreen(id);
    case 'findings':
      return viewFindingsList();
    case 'finding':
      return viewFinding(id);
    case 'management-attestation':
      return viewManagementAttestation(id);
    case 'assurance-pack':
      return viewAssurancePack(id);
    case 'board-pack':
      return viewBoardPack(id);
    case 'audit':
      return viewAudit();
    case 'demo':
      return viewDemo(id);
    case 'ingestion':
      if (id === 'live-verification') return viewLiveVerificationEvidence(rest[0] || '');
      if (id === 'run' && rest[1]) return viewIngestionRun(rest[1]);
      if (id === 'item' && rest[1]) return viewIngestionItem(rest[1]);
      if (id === 'candidate' && rest[1]) return viewChangeCandidate(rest[1]);
      return viewIngestionMonitor();
    case 'source-document':
      return viewSourceDocument(id);
    case 'governance':
      return viewGovernanceRegister();
    case 'approval':
      return viewApprovalStep(id);
    case 'attestation':
      return viewAttestation(id);
    case 'exception':
      return viewException(id);
    case 'control-test':
      return viewControlTest(id);
    case 'ai-governance':
      return viewAiGovernanceRegister();
    case 'ai-operations':
      return viewAiOperations();
    case 'ai-execution':
      return viewAiExecutionDetail(id);
    case 'ai-analysis':
      return viewAiAnalysis(id);
    case 'ai-model':
      return viewAiModel(id);
    case 'ai-use-case':
      return viewAiUseCase(id);
    case 'ai-config':
      return viewAiConfig(id);
    case 'admin':
      if (id === 'organisation') return viewAdminOrganisation();
      if (id === 'sources') return viewAdminSources();
      if (id === 'platform') return viewAdminPlatform();
      if (id === 'health') return viewAdminHealth();
      if (id === 'readiness') return viewAdminReadiness();
      if (id === 'ai') return viewAdminAi();
      if (id === 'classification-policy') return viewAdminClassificationPolicy();
      if (id === 'qa') return viewQaDashboard();
      return viewAdmin();
    case 'legislation':
      if (id === 'staging') return viewLegislationStaging();
      return viewLegislationDetail(id);
    case 'tpr':
      if (id === 'staging') return viewTprStaging();
      return viewTprPublication(id);
    case 'basel':
      if (id === 'staging') return viewBaselStaging();
      if (id === 'uk-implementation') return viewBaselUkImplementation();
      return viewBaselPublication(id);
    case 'landscape':
      if (!id) return viewLandscapeHome();
      if (id === 'gaps') return viewLandscapeGaps();
      if (id === 'matrix') return viewLandscapeMatrix();
      if (id === 'preferences') return viewLandscapePreferences();
      if (id === 'search') {
        try {
          return viewLandscapeSearch(decodeURIComponent(rest.join('/') || ''));
        } catch {
          return viewLandscapeSearch(rest.join('/') || '');
        }
      }
      if (id === 'framework' && rest[1]) return viewFrameworkDetail(rest[1]);
      if (id === 'regulator' && rest[1]) return viewRegulatorDetail(rest[1]);
      if (rest[0]) {
        const tabSlug = rest[0];
        const knownTabs = [
          'frameworks',
          'regulators',
          'compliance-themes',
          'publications',
          'changes',
          'obligations',
          'risks-controls',
          'coverage',
        ];
        if (knownTabs.includes(tabSlug)) return viewSectorDetail(id, tabSlug);
      }
      return viewSectorDetail(id, 'overview');
    default:
      return viewDashboard();
  }
}

function viewAskRi() {
  const s = getState();
  return renderAskRiPage(s, { lastAsk: s._lastAskRi });
}

function viewDashboard() {
  const s = getState();
  const connected = isConnectedBackendActive(s);
  if (isConnectedModeIntent(s) && !connected) {
    const err = s.connectivity?.error || "not_authenticated";
    const mode = s.connectivity?.mode || "connected_error";
    return `
    ${pageHeader({
      eyebrow: "CONNECTED STAGING",
      title: mode === "connecting" ? "Connecting to staging APIs…" : "Connected staging unavailable",
      subtitle:
        "Demo mock dashboards are not shown when connected mode is requested. Operational UAT requires a valid Clerk session and tenant-scoped API data.",
    })}
    <section class="ri-panel ri-alert ri-alert--readonly">
      <p><strong>Status:</strong> ${esc(String(mode))}${err ? ` — ${esc(String(err))}` : ""}</p>
      <p class="ri-muted">Sign in at <code>/sign-in</code>, then reload the Design Lab. Live tenant data loads automatically; use <strong>Admin → Platform</strong> to retry or enter presentation mode.</p>
    </section>`;
  }
  return renderOperationalConcept1Dashboard();
}


function buildWorkQueuePreview(s, limit) {
  const items = buildWorkQueue(s, s.scenarioId).filter((w) => w.ownerId === s.currentDemoUserId).slice(0, limit);
  if (!items.length) return '<li class="ri-muted">No assignments for current demo user</li>';
  return items.map((w) => `<li><a href="#/work">${esc(w.entityType)} ${esc(w.id)}</a> — ${esc(w.title.slice(0, 50))}… ${w.dueDate ? `· due ${formatDate(w.dueDate)}` : ''}</li>`).join('');
}

function linkHref(e) {
  const m = { Publication: 'publication', 'Impact Assessment': 'assessment', Obligation: 'obligation', Action: 'action', Policy: 'policy' };
  const seg = m[e.recordType];
  return seg ? `#/${seg}/${e.recordId}` : '#/calendar';
}

function viewFeed() {
  const s = getState();
  if (isConnectedBackendActive(s)) {
    const ready = assertConnectedCatalogueReady(s);
    if (!ready.ok) return ready.html;
    const pubs = [...getViewPublications()].sort((a, b) =>
      String(b.publishedDate || '').localeCompare(String(a.publishedDate || '')),
    );
    return `${pageHeader('Regulatory Feed', 'Staging catalogue publications · connected read-only')}
      ${connectedCatalogueBanner(s)}
      ${connectedWorkModeBanner(s)}
      <p class="ri-muted">Regulator-associated catalogue items only — not confirmed organisational applicability.</p>
      <div class="ri-metrics-row">
        <span>Catalogue publications: <strong>${pubs.length}</strong></span>
      </div>
      <div class="ri-feed-list" id="feed-list">
        ${
          pubs.length
            ? pubs
                .map(
                  (p) => `
        <article class="ri-feed-card" data-feed-item>
          <header>
            <span class="ri-feed-card__reg">${esc(p.regulator)}</span>
            <h2><a class="ri-link-title" href="#/publication/${p.id}">${esc(p.title)}</a></h2>
            <p class="ri-muted">${esc(p.display?.reference || '—')} · ${esc(p.publicationType || '—')} · Published ${formatDate(p.publishedDate)}</p>
          </header>
          <p class="ri-feed-card__summary">${esc(p.summary || p.display?.classification || '—')}</p>
          <div class="ri-feed-card__actions">
            <a class="ri-btn ri-btn--sm" href="#/publication/${p.id}">Open</a>
            <a class="ri-btn ri-btn--sm ri-btn--ghost" href="#/intake/${p.id}">Intake</a>
          </div>
        </article>`,
                )
                .join('')
            : '<p class="ri-muted">No publications in staging catalogue.</p>'
        }
      </div>`;
  }
  const pubs = scenarioFilter(s.publications);
  const newToday = pubs.filter((p) => p.publishedDate === '2026-10-07').length;
  const unreviewed = pubs.filter((p) => p.unreviewed).length;
  const likely = pubs.filter((p) => (p.applicabilityRecommendation || '').includes('Applicable')).length;
  const high = pubs.filter((p) => p.priority === 'High').length;

  const cards = pubs
    .map((p) =>
      tplPubCard({
        id: p.id,
        regulator: p.regulator,
        type: p.publicationType,
        title: p.title,
        summary: p.aiSummary || '',
        statusHtml: `${tplBadge(String(p.priority || 'med').toLowerCase(), p.priority)}${tplBadge('progress', p.applicabilityRecommendation || '—')}${tplBadge('open', p.workflowStatus || '—')}`,
        published: formatDate(p.publishedDate),
        href: `#/publication/${p.id}`,
        searchText: `${p.title} ${p.reference} ${p.topic}`,
        metaExtra: `<span class="ri-ds-link-meta" style="margin:0">${esc(p.reference)}</span>`,
        actions: `<a class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" href="#/publication/${p.id}">Open</a>
          <a class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" href="#/applicability/${p.id}">Review applicability</a>
          <a class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" href="#/assessment/IA-0042">Start assessment</a>`,
      }).replace(
        'data-library-card data-library-row',
        `data-feed-item data-priority="${esc(p.priority)}" data-regulator="${esc(p.regulator)}" data-library-card`,
      ),
    )
    .join('');
  return `<div data-tpl="intelligence-library">
    ${tplPageHead({
      kicker: 'Intelligence Library',
      title: 'Regulatory Feed',
      desc: 'New regulatory developments requiring triage and review.',
      demo: true,
    })}
    ${tplToolbar(`
      ${tplSearch({ id: 'feed-search', placeholder: 'Search title, reference, topic, regulator…', ariaLabel: 'Search', attrs: 'data-filter-target="feed-list"' })}
      ${tplSelectNative({ id: 'feed-filter-priority', label: 'Priority', options: [{ value: '', label: 'All priorities' }, 'High', 'Medium', 'Low'], attrs: 'data-filter-feed="priority"' })}
      ${tplSelectNative({ id: 'feed-filter-reg', label: 'Regulator', options: [{ value: '', label: 'All regulators' }, 'FCA', 'PRA'], attrs: 'data-filter-feed="regulator"' })}
    `)}
    ${tplSummaryCards([
      ['New today', String(newToday)],
      ['Unreviewed', String(unreviewed)],
      ['Likely applicable', String(likely)],
      ['High priority', String(high)],
    ])}
    <div class="ri-ds-pub-grid" id="feed-list" style="margin-top:14px">${cards}</div>
  </div>`;
}

function renderConnectedChangeRegisterRow(s, c, { includeProvenance = false, includeDeadline = false } = {}) {
  const provCell = includeProvenance
    ? `<td>${badge(c.labClassificationLabel || c.labClassification || '—')}</td>`
    : '';
  const deadlineCell = includeDeadline ? `<td>${c.dueDate ? formatDate(c.dueDate) : '—'}</td>` : '';
  return `<tr>
      <td><a class="ri-link-title" href="#/change/${c.id}">${esc(c.externalKey || c.id.slice(0, 8))}</a></td>
      <td><a class="ri-link-title" href="#/change/${c.id}">${esc(c.title)}</a></td>
      <td><a class="ri-link-title" href="#/publication/${c.publicationId}">${esc(c.publicationTitle || c.publicationId)}</a></td>
      <td>${esc(getConnectedAssigneeLabel(s, c.ownerId))}</td>
      ${deadlineCell}
      <td>${badge(c.materiality)}</td>
      <td>${badge(c.status)}</td>
      <td>${badge(c.applicabilityDecision || c.applicabilityRecommendation || 'Pending')}</td>
      ${provCell}
    </tr>`;
}

function viewChangesRegister() {
  const s = getState();
  const connected = isConnectedBackendActive(s);
  const changes = connected ? getViewChanges() : scenarioFilter(s.changes);
  const uatChanges = connected ? getViewAuthorisedUatChanges() : [];
  const unverifiedChanges = connected ? getViewUnverifiedAuditChanges() : [];
  const changeProv = connected ? getConnectedChangeProvenance() : null;

  const createPanel =
    connected && isConnectedChangeWritesEnabled(s)
      ? (() => {
          const session = s.platformConfig?.backendSession;
          const uatModeEnabled = session?.authorisedUatChangeCreationEnabled === true;
          const modeOptions = `
            <label class="ri-radio"><input type="radio" name="create-change-mode" value="operational" data-create-change-mode checked /> Operational regulatory change</label>
            ${
              uatModeEnabled
                ? `<label class="ri-radio"><input type="radio" name="create-change-mode" value="uat_authorised" data-create-change-mode /> Authorised UAT / acceptance test</label>`
                : `<p class="ri-muted">Authorised UAT creation is disabled on this environment (requires staging flag and Compliance Manager role).</p>`
            }`;
          const pubOptions = getViewPublications()
            .map((p) => {
              const search = libraryPublicationSearchText(p);
              const ref = p.display?.reference || p.reference || p.id.slice(0, 8);
              const label = `${p.regulator || '—'} · ${ref} — ${p.title || p.id}`;
              return `<button type="button" class="ri-picker-option" role="option" data-create-change-pub-option data-pub-id="${esc(p.id)}" data-search="${esc(search)}">${esc(label)}</button>`;
            })
            .join('');
          const pubCount = getViewPublications().length;
          return `<section class="ri-panel ri-form ri-form--create-change" data-connected-create-change>
            <h2>Register regulatory change</h2>
            <p class="ri-muted">Choose creation mode — provenance is locked at registration and enforced server-side.</p>
            <fieldset class="ri-form__row ri-create-mode"><legend>Creation mode</legend>${modeOptions}</fieldset>
            <label class="ri-form__row">Publication
              <div class="ri-pub-combobox" data-create-change-pub-combobox>
                <input type="hidden" data-create-change-publication value="" />
                <button type="button" class="ri-pub-combobox__trigger" data-create-change-pub-trigger aria-haspopup="listbox" aria-expanded="false" aria-controls="create-change-pub-list">
                  <span data-create-change-pub-trigger-label>Select publication…</span>
                </button>
                <div class="ri-pub-combobox__menu" data-create-change-pub-menu hidden>
                  <input type="search" class="ri-search-full" data-create-change-publication-search placeholder="Search regulator, title, reference…" autocomplete="off" aria-controls="create-change-pub-list" />
                  <p class="ri-muted ri-pub-combobox__count" data-create-change-publication-count aria-live="polite">${pubCount} publication${pubCount === 1 ? '' : 's'} — type to filter</p>
                  <p class="ri-muted" data-create-change-publication-empty hidden>No publications match this search.</p>
                  <div class="ri-picker-list ri-picker-list--compact" id="create-change-pub-list" role="listbox" data-create-change-publication-list>${pubOptions || '<p class="ri-muted">No publications loaded yet.</p>'}</div>
                </div>
              </div>
              <p class="ri-muted ri-create-change-selected" data-create-change-publication-selected hidden aria-live="polite"></p>
            </label>
            <label class="ri-form__row">Title <input type="text" data-create-change-title required maxlength="500" placeholder="Change title" /></label>
            <label class="ri-form__row">Change type <input type="text" data-create-change-type value="Policy update" maxlength="200" /></label>
            <div class="ri-form__actions">
              <button type="button" class="ri-btn ri-btn--primary" data-connected-create-change-submit>Register change</button>
            </div>
          </section>`;
        })()
      : '';

  const subtitle = connected
    ? isConnectedChangeWritesEnabled(s)
      ? 'Tenant-scoped regulatory changes · connected writes enabled'
      : 'Tenant-scoped regulatory changes · connected read-only'
    : 'DEMO — first-class change records';

  if (connected && !isConnectedCatalogueReady(s)) {
    return `${pageHeader('Regulatory Changes', subtitle)}
      ${connectedCatalogueBanner(s)}
      <p class="ri-muted" data-connected-changes-loading="true">Loading tenant regulatory changes from staging catalogue…</p>`;
  }

  if (!connected) {
    const rows = changes.map(
      (c) => `<tr class="${c.id === changes[0]?.id ? 'is-selected' : ''}">
      <td><a class="ri-ds-link ri-ds-link-cite ri-link-title" href="#/change/${c.id}">${esc(c.externalKey || c.id.slice(0, 8))}</a></td>
      <td><a class="ri-ds-link ri-ds-link--compact ri-link-title" href="#/change/${c.id}">${esc(c.title)}</a></td>
      <td><a class="ri-ds-link ri-ds-link--inline" href="#/publication/${c.publicationId}">${esc(c.publicationTitle || c.publicationId)}</a></td>
      <td>${esc(personName(s, c.ownerId) || '—')}</td>
      <td>${tplBadge(String(c.materiality || 'med').toLowerCase(), c.materiality)}</td>
      <td>${tplBadge(String(c.status || 'open').toLowerCase().replace(/\s+/g, '-'), c.status)}</td>
      <td>${tplBadge('pending', c.applicabilityDecision || c.applicabilityRecommendation || 'Pending')}</td>
      <td><a class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" href="#/change/${c.id}">Open</a></td>
    </tr>`,
    );
    const first = changes[0];
    const aside = first
      ? tplRegisterDetailAside({
          title: first.title,
          idLabel: { href: `#/change/${first.id}`, text: `${first.externalKey || first.id} · ${personName(s, first.ownerId) || 'Unassigned'}` },
          metaHtml: `${tplBadge(String(first.materiality || 'med').toLowerCase(), first.materiality)}${tplBadge('progress', first.status)}`,
          bodyHtml: `<p>Publication ${esc(first.publicationTitle || first.publicationId || '—')}. Open the change record for applicability, assessments and assurance lineage.</p>`,
          actionsHtml: `<a class="ri-ds-btn ri-ds-btn--primary" href="#/change/${first.id}">Open change</a>
            <a class="ri-ds-btn ri-ds-btn--secondary" href="#/publication/${first.publicationId}">Source publication</a>`,
        })
      : `<h3 class="ri-ds-panel__title">Record detail</h3>${tplEmpty({ title: 'No change selected' })}`;
    return `<div data-tpl="enterprise-register">
      ${tplPageHead({
        kicker: 'Enterprise Register',
        title: 'Regulatory Changes',
        desc: 'Sortable register with summary indicators, filters, status badges and record detail.',
        demo: true,
      })}
      ${createPanel}
      ${tplSummaryCards([
        ['Total', String(changes.length)],
        ['High materiality', String(changes.filter((c) => c.materiality === 'High').length)],
        ['In assessment', String(changes.filter((c) => /assessment|progress/i.test(c.status || '')).length)],
        ['Awaiting review', String(changes.filter((c) => /await|review/i.test(c.status || '')).length)],
      ])}
      ${tplWorkspace({
        primaryHtml: rows.length
          ? tplTableShell({
              toolbar: `${tplSearch({ id: 'changes-search', placeholder: 'Search changes…', ariaLabel: 'Search changes', compact: true })}`,
              thead: `<tr><th>ID</th><th>Title</th><th>Publication</th><th>Owner</th><th>Materiality</th><th>Status</th><th>Applicability</th><th>Actions</th></tr>`,
              tbody: rows.join(''),
              pagination: tplPagination({ meta: `Showing 1–${rows.length} of ${rows.length} changes` }),
            })
          : tplEmpty({ title: 'No tenant regulatory changes recorded for this organisation' }),
        asideHtml: aside,
      })}
    </div>`;
  }

  const operationalRows = changes.map((c) => renderConnectedChangeRegisterRow(s, c));
  const uatRows = uatChanges.map((c) => renderConnectedChangeRegisterRow(s, c, { includeProvenance: true, includeDeadline: true }));
  const unverifiedRows = unverifiedChanges.map((c) => renderConnectedChangeRegisterRow(s, c, { includeProvenance: true, includeDeadline: true }));

  const provSummary = changeProv
    ? `<p class="ri-muted">Provenance (tenant changes loaded): operational <strong>${changeProv.operational ?? 0}</strong> · authorised UAT <strong>${changeProv.uatAuthorised ?? 0}</strong> · unverified audit <strong>${changeProv.unverified ?? 0}</strong> · synthetic excluded <strong>${changeProv.syntheticUat ?? 0}</strong></p>`
    : '';

  return `${pageHeader('Regulatory Changes', subtitle)}
    ${connectedCatalogueBanner(s)}
    ${connectedWorkModeBanner(s)}
    ${provSummary}
    ${createPanel}
    <section class="ri-panel"><h2>Operational changes</h2>
      <p class="ri-muted">Server-enforced operational scope — UAT-labelled and unverified tenant rows are excluded from compliance counters.</p>
      ${
        operationalRows.length
          ? dataTable(['Ref / ID', 'Title', 'Publication', 'Owner', 'Materiality', 'Status', 'Applicability'], operationalRows)
          : connectedRegisterEmpty('operational regulatory changes')
      }
    </section>
    <section class="ri-panel"><h2>Authorised UAT / audit changes</h2>
      <p class="ri-muted">Acceptance-test changes with trustworthy provenance (e.g. Phase 8D.3 Consumer Duty). Visible for audit; not counted as operational.</p>
      ${
        uatRows.length
          ? dataTable(
              ['Ref / ID', 'Title', 'Publication', 'Owner', 'Deadline', 'Materiality', 'Status', 'Applicability', 'Classification'],
              uatRows,
            )
          : emptyState('No authorised UAT regulatory changes on this tenant.')
      }
    </section>
    <section class="ri-panel"><h2>Unverified provenance (audit)</h2>
      <p class="ri-muted">Tenant rows without confirmed operational or UAT acceptance provenance. Shown for audit only — do not treat as operational compliance evidence.</p>
      ${
        unverifiedRows.length
          ? dataTable(
              ['Ref / ID', 'Title', 'Publication', 'Owner', 'Deadline', 'Materiality', 'Status', 'Applicability', 'Classification'],
              unverifiedRows,
            )
          : emptyState('No unverified tenant changes in the connected register.')
      }
    </section>`;
}

function viewVersion(id) {
  const blocked = guardConnectedDemoSubroute('Version intelligence', {
    subtitle: 'Design Lab demonstration only',
    links: `<p><a href="#/publication/${esc(id || '')}">Publication record</a> · <a href="#/library">Library</a></p>`,
  });
  if (blocked) return blocked;
  const p = getPublication(id);
  const s = getState();
  const diff = s.versionDiffs[id];
  if (!p || !diff) {
    return `${pageHeader('Version intelligence', 'DEMO')}<p class="ri-muted">No version comparison mock for this publication. Try PUB-001 or PUB-002.</p>
      <a href="#/publication/${id || 'PUB-001'}">Back to publication</a>`;
  }
  return `
    ${pageHeader('Version intelligence', `${p.title} — ${diff.provisionCount} provisions changed (simulated)`)}
    <div class="ri-version-grid">
      <div class="ri-panel"><h3>Previous</h3><p>${esc(diff.previousLabel)}</p>
        <ul>${diff.removed.map((x) => `<li class="ri-diff-remove">${esc(x)}</li>`).join('')}</ul>
      </div>
      <div class="ri-panel"><h3>Current</h3><p>${esc(diff.currentLabel)}</p>
        <ul>${diff.added.map((x) => `<li class="ri-diff-add">${esc(x)}</li>`).join('')}</ul>
        <ul>${diff.changed.map((x) => `<li class="ri-diff-change">${esc(x)}</li>`).join('')}</ul>
      </div>
    </div>
    <section class="ri-subsection"><h3>Downstream impact (mock)</h3>
      <p>Obligations: ${diff.affected.obligations.map((o) => linkRecord('Obligation', o, o)).join(', ')}</p>
      <p>Policies: ${diff.affected.policies.map((x) => linkRecord('Policy', x, x)).join(', ')}</p>
      <p>Risks: ${diff.affected.risks.map((x) => linkRecord('Risk', x, x)).join(', ')}</p>
      <p>Controls: ${diff.affected.controls.map((x) => linkRecord('Control', x, x)).join(', ')}</p>
      <p>Actions: ${diff.affected.actions.map((x) => linkRecord('Action', x, x)).join(', ')}</p>
    </section>`;
}

function viewApplicability(id) {
  const s = getState();
  if (isConnectedBackendActive(s)) {
    const p = getPublication(id);
    if (!p) return notFound('Publication', id);
    return renderConnectedApplicabilityView(id, p, p._detail?.applicability || null, {
      detailLoaded: Boolean(p._detail),
      currentUserId: s.platformConfig?.backendSession?.userId || null,
    });
  }
  const blocked = guardConnectedDemoSubroute('Applicability assessment', {
    links: `<p><a href="#/publication/${esc(id || '')}">Publication</a> · <a href="#/intake/${esc(id || '')}">Intake</a></p>`,
  });
  if (blocked) return blocked;
  const p = getPublication(id);
  if (!p) return notFound('Publication', id);
  const org = s.org;
  return `
    ${pageHeader('Applicability assessment', p.title)}
    ${aiRecommendation({
      recommendation: 'Applicable',
      confidence: p.applicabilityConfidence || 89,
      reasoning: `${org.name} provides retail financial products within the scope of the FCA Consumer Duty requirements.`,
      citation: id === 'PUB-001' ? 'FCA PS26/14 §3.12–3.18' : 'Mock handbook reference',
      pubId: id,
    })}
    <div class="ri-panel">
      <h3>Organisation regulatory profile (DEMO)</h3>
      <dl class="ri-dl">
        <dt>Organisation</dt><dd>${esc(org.name)}</dd>
        <dt>Legal entities</dt><dd>${org.entities.join(', ')}</dd>
        <dt>Jurisdictions</dt><dd>${org.jurisdictions.join(', ')}</dd>
        <dt>Regulators</dt><dd>${org.regulators.join(', ')}</dd>
        <dt>Activities</dt><dd>${org.activities.join(', ')}</dd>
      </dl>
    </div>
    <form class="ri-form" id="applicability-form" data-pub-id="${esc(id)}">
      <label>Decision<textarea name="justification" rows="3" placeholder="Justification if overriding…"></textarea></label>
      <div class="ri-form__actions">
        <button type="button" class="ri-btn ri-btn--primary" data-applicability="accept">Accept recommendation</button>
        <button type="button" class="ri-btn ri-btn--ghost" data-applicability="override-applicable">Override: Applicable</button>
        <button type="button" class="ri-btn ri-btn--ghost" data-applicability="override-possible">Override: Possibly Applicable</button>
        <button type="button" class="ri-btn ri-btn--ghost" data-applicability="override-na">Override: Not Applicable</button>
      </div>
    </form>`;
}

function filterAuditEvents(events) {
  const sid = getState().scenarioId;
  if (!sid || sid === 'all') return events;
  const typeGetters = {
    Publication: getPublication,
    'Regulatory Change': getChange,
    Change: getChange,
    'Impact Assessment': getAssessment,
    Obligation: getObligation,
    Risk: getRisk,
    Control: getControl,
    Policy: getPolicy,
    Action: getAction,
    Evidence: getEvidence,
  };
  return events.filter((e) => {
    const g = typeGetters[e.recordType];
    const rec = g?.(e.recordId);
    if (rec?.scenario) return rec.scenario === sid;
    if (e.relatedIds?.length) {
      return e.relatedIds.some((rid) => {
        const p = getPublication(rid);
        if (p) return p.scenario === sid;
        const c = getChange(rid);
        if (c) return c.scenario === sid;
        return false;
      });
    }
    return false;
  });
}

function filterCalendarEvents(events) {
  const s = getState();
  const sid = s.scenarioId;
  if (!sid || sid === 'all') return events;
  const matchId = (e) => {
    const map = {
      Publication: () => getPublication(e.recordId)?.scenario,
      'Impact Assessment': () => getAssessment(e.recordId)?.scenario,
      Obligation: () => getObligation(e.recordId)?.scenario,
      Action: () => getAction(e.recordId)?.scenario,
      Policy: () => getPolicy(e.recordId)?.scenario,
      'Regulatory Change': () => getChange(e.recordId)?.scenario,
    };
    return map[e.recordType]?.();
  };
  return events.filter((ev) => matchId(ev) === sid);
}

function viewAssessments() {
  const s = getState();
  const connected = isConnectedBackendActive(s);
  const list = connected ? getViewImpactAssessments() : scenarioFilter(s.assessments);
  const rows = list.map(
    (a) => `<tr data-href="#/assessment/${a.id}" class="ri-row-link">
      <td><a class="ri-link-title" href="#/assessment/${a.id}">${esc(a.externalKey || a.id.slice(0, 8))}</a></td>
      <td>${esc(a.title)}</td>
      <td>${a.changeId ? `<a href="#/change/${esc(a.changeId)}">${esc(a.changeTitle || a.changeId.slice(0, 8))}</a>` : '—'}</td>
      <td>${esc(a.ownerLabel || a.owner || '—')}</td>
      <td>${badge(a.materiality)}</td>
      <td>${badge(a.status)}</td>
      <td>${formatDate(a.dueDate)}</td>
    </tr>`,
  );
  const uatList = connected ? getViewAuthorisedUatImpacts() : [];
  const uatRows = uatList.map(
    (a) => `<tr data-href="#/assessment/${a.id}" class="ri-row-link">
      <td><a class="ri-link-title" href="#/assessment/${a.id}">${esc(a.externalKey || a.id.slice(0, 8))}</a></td>
      <td>${esc(a.title)}</td>
      <td>${a.sourceRegulatoryObligationId ? `<a href="#/obligation/${esc(a.sourceRegulatoryObligationId)}">${esc(String(a.sourceRegulatoryObligationId).slice(0, 8))}</a>` : '—'}</td>
      <td>${badge(a.dataProvenance || 'uat_authorised')}</td>
      <td>${badge(a.status)}</td>
    </tr>`,
  );
  const uatSection = connected
    ? `<section class="ri-panel"><h2>Authorised UAT impact assessments</h2>
        <p class="ri-muted">Excluded from operational dashboard metrics. Open a row to follow the obligation, risks and approval history.</p>
        ${
          uatRows.length
            ? dataTable(['ID', 'Title', 'Obligation', 'Provenance', 'Status'], uatRows)
            : '<p class="ri-muted">No authorised UAT impact assessments in this tenant.</p>'
        }</section>`
    : '';
  const first = list[0];
  const stageSteps = [
    { label: 'Intake', done: true },
    { label: 'Scoping', done: Boolean(first), active: first && /scop/i.test(first.status || '') },
    { label: 'Maker review', active: first && /review|submit/i.test(first.status || '') },
    { label: 'Approved', done: first && /approv/i.test(first.status || '') },
  ];
  const aside = first
    ? `<h3 class="ri-ds-panel__title">Assessment workspace</h3>
      <a class="ri-ds-link ri-ds-link--title ri-link-title" href="#/assessment/${first.id}">${esc(first.title)}</a>
      <p class="ri-ds-link-meta">${esc(first.externalKey || first.id.slice(0, 8))} · ${esc(first.ownerLabel || first.owner || '—')} · Due ${formatDate(first.dueDate)}</p>
      ${tplStage(stageSteps)}
      <p class="ri-ds-prose" style="margin-top:10px">Linked change: ${
        first.changeId
          ? `<a class="ri-ds-link ri-ds-link--inline" href="#/change/${esc(first.changeId)}">${esc(first.changeTitle || first.changeId.slice(0, 8))}</a>`
          : '—'
      }</p>
      <div class="ri-ds-btn-row" style="margin-top:14px">
        <a class="ri-ds-btn ri-ds-btn--primary" href="#/assessment/${first.id}">Open assessment</a>
        <a class="ri-ds-btn ri-ds-btn--secondary" href="#/assessment/${first.id}">Evidence &amp; lineage</a>
      </div>`
    : `<h3 class="ri-ds-panel__title">Assessment workspace</h3>${tplEmpty({ title: 'No assessment selected' })}`;
  const table = rows.length
    ? tplTableShell({
        toolbar: `${tplSearch({ id: 'ia-search', placeholder: 'Search assessments…', ariaLabel: 'Search assessments', compact: true })}
          ${tplSelectNative({ id: 'ia-owner-filter', label: 'Owner', options: [{ value: '', label: 'All owners' }], attrs: 'data-ia-owner-filter' })}`,
        thead: `<tr><th>ID</th><th>Title</th><th>Change</th><th>Owner</th><th>Materiality</th><th>Status</th><th>Due</th></tr>`,
        tbody: rows.join(''),
        pagination: tplPagination({ meta: `Showing 1–${rows.length} of ${rows.length} assessments` }),
      })
    : tplEmpty({ title: 'No operational impact assessments for this organisation' });
  return `<div data-tpl="workflow-workspace">
    ${tplPageHead({
      kicker: 'Workflow Workspace',
      title: 'Impact Assessments',
      desc: connected
        ? 'Workflow overview with owners, deadlines, linked records and review controls · connected tenant data.'
        : 'Workflow overview with owners, deadlines, structured forms, linked records, evidence and review controls.',
      demo: !connected,
    })}
    ${connected ? connectedCatalogueBanner(s) : ''}
    ${connected ? connectedWorkModeBanner(s) : ''}
    ${tplSummaryCards([
      ['Active', String(list.length)],
      ['In review', String(list.filter((a) => /review|submit/i.test(a.status || '')).length)],
      ['Approved', String(list.filter((a) => /approv/i.test(a.status || '')).length)],
      ['UAT / audit', String(uatList.length)],
    ])}
    ${tplWorkspace({ primaryHtml: table, asideHtml: aside })}
    ${uatSection}
  </div>`;
}

function viewAssessment(id) {
  const s = getState();
  const connectedActive = isConnectedBackendActive(s);
  const a = getAssessment(id);
  if (connectedActive && !a) {
    return `${connectedCatalogueBanner(s)}
      ${connectedWorkModeBanner(s)}
      <p class="ri-muted" data-connected-assessment-loading="true">Loading tenant impact assessment from staging…</p>`;
  }
  if (!a) return notFound('Impact Assessment', id);
  const connected = connectedActive && a._connected;
  const p = a.publicationId ? getPublication(a.publicationId) : null;
  if (connected) {
    return `${connectedCatalogueBanner(s)}
      ${connectedWorkModeBanner(s)}
      ${entityHero(a.id.slice(0, 8), a.title, [
        { label: 'Materiality', value: a.materiality, badge: true },
        { label: 'Status', value: a.status, badge: true },
        { label: 'Owner', value: a.ownerLabel || '—' },
        { label: 'Due', value: formatDate(a.dueDate) },
      ], [
        { label: 'Impact Assessments', href: '#/assessments' },
        { label: a.id.slice(0, 8) },
      ])}
      <p class="ri-muted">Change: ${a.changeId ? linkRecord('Regulatory Change', a.changeId, a.changeTitle || a.changeId) : '—'}</p>
      ${a.sourceRegulatoryObligationId ? `<p>Obligation: ${linkRecord('Obligation', a.sourceRegulatoryObligationId, a.sourceRegulatoryObligationId)}</p>` : ''}
      <section class="ri-panel"><h3>Linked risks</h3>${
        (a.riskIds || []).length
          ? `<ul>${a.riskIds.map((rid) => `<li><a href="#/risk/${esc(rid)}">${esc(String(rid).slice(0, 8))}…</a></li>`).join('')}</ul>`
          : '<p class="ri-muted">No linked risks yet.</p>'
      }</section>
      ${renderConnectedImpactEditPanel(id, a)}
      ${renderConnectedImpactWorkflowPanel(id)}
      <div class="ri-form__actions" hidden aria-hidden="true"></div>`;
  }
  const oblAi = renderIaObligationPanel(id, s);
  return `
    ${entityHero(a.id, a.title, [
      { label: 'Materiality', value: a.materiality, badge: true },
      { label: 'Status', value: a.status, badge: true },
      { label: 'Owner', value: personName(s, a.ownerId) || a.owner },
      { label: 'Due', value: formatDate(a.dueDate) },
      { label: 'Regulator', value: p?.regulator || '—' },
    ], [
      { label: 'Regulatory Intelligence', href: '#/dashboard' },
      { label: 'Impact Assessments', href: '#/assessments' },
      { label: a.id },
    ])}
    <p class="ri-muted">Originating: ${p ? linkRecord('Publication', p.id, p.title) : ''} · Change: ${a.changeId ? linkRecord('Regulatory Change', a.changeId, a.changeId) : '—'}</p>
    ${oblAi}
    <div class="ri-panel">
      <h3>FORGENIQ AI assessment (DEMO)</h3>
      <p>${esc(a.aiSummary)}</p>
      <p>Affected: ${a.policyIds?.length || 0} policies · ${a.controlIds?.length || 0} controls · ${a.riskIds?.length || 0} risks · ${a.processes?.length || 0} processes</p>
    </div>
    <dl class="ri-dl ri-dl--wide">
      <dt>Materiality</dt><dd>${badge(a.materiality)}</dd>
      <dt>Status</dt><dd>${badge(a.status)}</dd>
      <dt>Owner</dt><dd>${esc(a.owner)}</dd>
      <dt>Reviewer</dt><dd>${esc(a.reviewer)}</dd>
      <dt>Approver</dt><dd>${esc(a.approver)}</dd>
      <dt>Entities</dt><dd>${(a.entities || []).join(', ')}</dd>
      <dt>Business units</dt><dd>${(a.businessUnits || []).join(', ')}</dd>
    </dl>
    ${renderAssessmentGovernance(id)}
    <div class="ri-form__actions" data-assessment-id="${esc(id)}">
      <button type="button" class="ri-btn ri-btn--ghost" data-ia-action="draft">Save Draft</button>
      <button type="button" class="ri-btn ri-btn--primary" data-ia-action="review">Submit for Review</button>
      <button type="button" class="ri-btn ri-btn--primary" data-ia-action="approve">Approve</button>
      <button type="button" class="ri-btn ri-btn--ghost" data-ia-action="reject">Reject</button>
      <button type="button" class="ri-btn ri-btn--ghost" data-ia-action="back">Send Back</button>
    </div>
    <section class="ri-subsection"><h3>Linked policies</h3>
      <ul>${(a.policyIds || []).map((pid) => `<li>${linkRecord('Policy', pid, pid)}</li>`).join('')}</ul>
    </section>
    ${renderTraceSection('Impact Assessment', id)}`;
}

function viewObligations() {
  const s = getState();
  const connected = isConnectedBackendActive(s);
  const obls = connected ? getViewObligations() : scenarioFilter(s.obligations);
  const uatObls = connected ? getViewAuthorisedUatObligations() : [];
  const portfolio = connected ? null : summarizeObligationPortfolio(obls);
  const rows = obls.map((o) => {
    const statement = o.title || o.statement || '';
    const snippet = statement.length > 60 ? `${statement.slice(0, 60)}…` : statement;
    return `<tr class="ri-row-link" data-ri-detail-row="obligation" data-ri-detail-id="${esc(o.id)}">
      <td><a class="ri-link-title" href="#/obligation/${o.id}">${esc(o.externalKey || o.id.slice(0, 8))}</a>${peekButton('obligation', o.id, o.externalKey || snippet)}</td>
      <td>${esc(snippet)}</td>
      <td>${o.publicationId ? `<a href="#/publication/${esc(o.publicationId)}">${esc(o.publicationTitle || o.publicationId.slice(0, 8))}</a>` : '—'}</td>
      <td>${esc(o.ownerLabel || o.owner || '—')}</td>
      <td>${badge(o.priority || '—')}</td>
      <td>${formatDate(o.effectiveDate)}</td>
      <td>${connected ? '—' : esc(o.coverage)}</td>
      <td>${badge(o.status)}</td>
    </tr>`;
  });
  const uatRows = uatObls.map((o) => {
    const statement = o.title || o.statement || '';
    const snippet = statement.length > 60 ? `${statement.slice(0, 60)}…` : statement;
    return `<tr class="ri-row-link" data-ri-detail-row="obligation" data-ri-detail-id="${esc(o.id)}">
      <td><a class="ri-link-title" href="#/obligation/${o.id}">${esc(o.externalKey || o.id.slice(0, 8))}</a>${peekButton('obligation', o.id, o.externalKey || snippet)}</td>
      <td>${esc(snippet)}</td>
      <td>${o.changeId ? `<a href="#/change/${esc(o.changeId)}">${esc(String(o.changeId).slice(0, 8))}</a>` : '—'}</td>
      <td>${badge(o.dataProvenance || 'uat_authorised')}</td>
      <td>${esc(o.ownerLabel || o.owner || '—')}</td>
      <td>${badge(o.status)}</td>
    </tr>`;
  });
  const uatSection = connected
    ? `<section class="ri-panel"><h2>Authorised UAT obligations</h2>
        <p class="ri-muted">Excluded from operational dashboard metrics. Open a row to follow impact, risk, control and assurance.</p>
        ${
          uatRows.length
            ? dataTable(['ID', 'Statement', 'Change', 'Provenance', 'Owner', 'Status'], uatRows)
            : '<p class="ri-muted">No authorised UAT obligations in this tenant.</p>'
        }</section>`
    : '';
  const first = obls[0];
  const firstTitle = first ? first.title || first.statement || first.externalKey || first.id : 'Select an obligation';
  const firstMeta = first
    ? `${tplBadge(String(first.status || 'open').toLowerCase(), first.status || '—')}${tplBadge(String(first.priority || 'med').toLowerCase(), first.priority || '—')}`
    : '';
  const aside = first
    ? tplRegisterDetailAside({
        title: firstTitle.length > 90 ? `${firstTitle.slice(0, 90)}…` : firstTitle,
        idLabel: {
          href: `#/obligation/${first.id}`,
          text: `${first.externalKey || first.id.slice(0, 8)} · Owner ${first.ownerLabel || first.owner || '—'}`,
        },
        metaHtml: firstMeta,
        bodyHtml: `<p>Due / effective ${formatDate(first.effectiveDate)}. Open the full record for lineage, linked risks/controls and maker-checker controls.</p>`,
        actionsHtml: `<a class="ri-ds-btn ri-ds-btn--primary" href="#/obligation/${first.id}">Open record</a>
          ${peekButton('obligation', first.id, first.externalKey || firstTitle)}`,
      })
    : `<h3 class="ri-ds-panel__title">Record detail</h3>${tplEmpty({ title: 'No obligation selected', hint: 'Choose a row to inspect detail.' })}`;
  const summary = connected
    ? tplSummaryCards([
        ['Operational', String(obls.length)],
        ['UAT / audit', String(uatObls.length)],
        ['High priority', String(obls.filter((o) => o.priority === 'High').length)],
        ['Owners', String(new Set(obls.map((o) => o.ownerLabel || o.owner).filter(Boolean)).size)],
      ])
    : tplSummaryCards([
        [UI_LABEL_OPEN_OBLIGATIONS, String(portfolio.counts.ACTIVE)],
        ['Draft', String(portfolio.counts.DRAFT)],
        ['In review', String(portfolio.counts.REVIEW)],
        ['Overdue', String(portfolio.flags.overdueActive)],
      ]);
  const table = rows.length
    ? tplTableShell({
        toolbar: `${tplSearch({ id: 'obligations-search', placeholder: 'Search obligations…', ariaLabel: 'Search obligations', compact: true, attrs: 'data-filter-target="obligations-tbody"' })}
          ${tplSelectNative({ id: 'ob-status-filter', label: 'Status', options: [{ value: '', label: 'All statuses' }, 'Open', 'Draft', 'In Review', 'Complete'], attrs: 'data-ob-status-filter' })}
          ${tplSelectNative({ id: 'ob-priority-filter', label: 'Priority', options: [{ value: '', label: 'All priorities' }, 'High', 'Medium', 'Low'], attrs: 'data-ob-priority-filter' })}`,
        thead: `<tr><th>ID</th><th>Title</th><th>Source</th><th>Owner</th><th>Priority</th><th>Effective</th><th>Coverage</th><th>Status</th></tr>`,
        tbody: rows.join(''),
        pagination: tplPagination({ meta: `Showing 1–${rows.length} of ${rows.length} obligations`, page: 1 }),
      }).replace('<tbody>', '<tbody id="obligations-tbody">')
    : tplEmpty({
        title: connected ? 'No operational obligations for this organisation' : 'No obligations for this organisation',
      });
  return `<div class="ri-terminal" data-ri-terminal="obligations" data-tpl="enterprise-register">
    ${tplPageHead({
      kicker: 'Enterprise Register',
      title: 'Obligations',
      desc: connected
        ? 'Sortable register with summary indicators, filters, record detail and linked workflows · connected tenant data.'
        : 'Sortable register with summary indicators, premium search, filters, status badges and record detail.',
      demo: !connected,
    })}
    ${connected ? connectedCatalogueBanner(s) : ''}
    ${connected ? connectedWorkModeBanner(s) : ''}
    ${summary}
    ${tplWorkspace({ primaryHtml: table, asideHtml: aside })}
    ${uatSection}
  </div>`;
}

function viewObligation(id) {
  const o = getObligation(id);
  if (!o) return notFound('Obligation', id);
  const s = getState();
  const connected = isConnectedBackendActive(s) && o._connected;
  if (connected) {
    const riskLinks = (o.risks || []).length
      ? o.risks
      : (o.riskIds || []).map((rid) => ({ id: rid, title: rid }));
    const controlLinks = (o.controls || []).length
      ? o.controls
      : (o.controlIds || []).map((cid) => ({ id: cid, name: cid }));
    const riskSection = riskLinks.length
      ? `<section class="ri-panel"><h3>Linked risks</h3><ul>${riskLinks
          .map((x) => `<li><a href="#/risk/${esc(x.id)}">${esc(x.title || x.id.slice(0, 8))}</a></li>`)
          .join('')}</ul></section>`
      : '<section class="ri-panel"><h3>Linked risks</h3><p class="ri-muted">No risks linked yet.</p></section>';
    const controlSection = controlLinks.length
      ? `<section class="ri-panel"><h3>Linked controls</h3><ul>${controlLinks
          .map((x) => `<li><a href="#/control/${esc(x.id)}">${esc(x.name || x.id.slice(0, 8))}</a></li>`)
          .join('')}</ul></section>`
      : '<section class="ri-panel"><h3>Linked controls</h3><p class="ri-muted">No controls linked directly to this obligation.</p></section>';
    return `${connectedCatalogueBanner(s)}
      ${connectedWorkModeBanner(s)}
      ${pageHeader(o.title || o.statement, o.externalKey || o.id.slice(0, 8))}
      <dl class="ri-dl">
        <dt>Status</dt><dd>${badge(o.status)}</dd>
        <dt>Priority</dt><dd>${badge(o.priority || '—')}</dd>
        <dt>Owner</dt><dd>${esc(o.ownerLabel || '—')}</dd>
        <dt>Effective</dt><dd>${formatDate(o.effectiveDate)}</dd>
        <dt>Due</dt><dd>${formatDate(o.dueDate)}</dd>
        <dt>Citation</dt><dd>${esc(o.citation || '—')}</dd>
        <dt>Change</dt><dd>${o.changeId ? linkRecord('Regulatory Change', o.changeId, o.changeTitle || o.changeId) : '—'}</dd>
        <dt>Publication</dt><dd>${o.publicationId ? linkRecord('Publication', o.publicationId, o.publicationTitle || o.publicationId) : '—'}</dd>
      </dl>
      ${riskSection}
      ${controlSection}
      ${renderConnectedObligationClassificationPanel(id, o)}
      ${renderConnectedObligationStage2ImpactPanel(id, o)}
      ${renderConnectedComplianceLifecyclePanel(id, o.complianceLifecycle)}
      ${renderConnectedObligationReviewPanel(id, o)}
      ${renderConnectedObligationEditPanel(id, o)}
      ${renderConnectedObligationLinkPanel(id, o)}
      ${renderConnectedObligationWorkflowPanel(id)}`;
  }
  const lineage = [
    { type: 'Publication', id: o.publicationId, label: o.publicationId },
    { type: 'Obligation', id: o.id, label: o.id },
    ...(o.policyIds || []).map((pid) => ({ type: 'Policy', id: pid, label: pid })),
    ...(o.riskIds || []).map((rid) => ({ type: 'Risk', id: rid, label: rid })),
    ...(o.controlIds || []).map((cid) => ({ type: 'Control', id: cid, label: cid })),
    ...(o.actionIds || []).map((aid) => ({ type: 'Action', id: aid, label: aid })),
    ...(o.evidenceIds || []).map((eid) => ({ type: 'Evidence', id: eid, label: eid })),
  ];
  return `
    ${pageHeader(o.statement, o.id)}
    <dl class="ri-dl">
      <dt>Source</dt><dd>${linkRecord('Publication', o.publicationId, o.publicationId)} · ${esc(o.citation)}</dd>
      <dt>Owner</dt><dd>${esc(o.owner)}</dd>
      <dt>Priority</dt><dd>${badge(o.priority)}</dd>
      <dt>Effective</dt><dd>${formatDate(o.effectiveDate)}</dd>
      <dt>Implementation</dt><dd>${badge(o.status)} · Coverage: ${esc(o.coverage)}</dd>
    </dl>
    <blockquote class="ri-source-quote">${esc(o.sourceText)}</blockquote>
    <h3>Lineage</h3>
    ${traceChain(lineage)}
    <section class="ri-subsection"><h3>Actions</h3>
      <ul>${(o.actionIds || []).map((aid) => `<li>${linkRecord('Action', aid, getAction(aid)?.description || aid)}</li>`).join('')}</ul>
    </section>
    ${renderObligationCoveragePanel(id)}
    ${renderTraceSection('Obligation', id)}`;
}

function enterpriseRegisterShell({
  title,
  desc,
  demo = false,
  banners = '',
  summaryItems = [],
  searchId = 'register-search',
  searchPlaceholder = 'Search…',
  thead,
  rowsHtml,
  emptyTitle,
  detail,
  extra = '',
}) {
  const table = rowsHtml
    ? tplTableShell({
        toolbar: tplSearch({
          id: searchId,
          placeholder: searchPlaceholder,
          ariaLabel: searchPlaceholder,
          compact: true,
        }),
        thead,
        tbody: rowsHtml,
        pagination: tplPagination({ meta: `Showing register rows` }),
      })
    : tplEmpty({ title: emptyTitle });
  return `<div data-tpl="enterprise-register">
    ${tplPageHead({ kicker: 'Enterprise Register', title, desc, demo })}
    ${banners}
    ${tplSummaryCards(summaryItems)}
    ${tplWorkspace({ primaryHtml: table, asideHtml: detail })}
    ${extra}
  </div>`;
}

function viewRisks() {
  const s = getState();
  const connected = isConnectedBackendActive(s);
  const list = connected ? getViewRisks() : scenarioFilter(s.risks);
  const uatList = connected ? getViewAuthorisedUatRisks() : [];
  const rows = list.map(
    (r) => `<tr><td><a class="ri-ds-link ri-ds-link-cite ri-link-title" href="#/risk/${r.id}">${esc(r.externalKey || r.id.slice(0, 8))}</a></td><td><a class="ri-ds-link ri-ds-link--compact ri-link-title" href="#/risk/${r.id}">${esc(r.title)}</a></td><td>${esc(r.category || '—')}</td>
      <td>${esc(r.owner || r.ownerLabel || '—')}</td><td>${esc(r.inherentRisk || '—')}</td><td>${esc(r.residualRisk || '—')}</td><td>${tplBadge(String(r.status || 'open').toLowerCase(), r.status)}</td>
      <td><a class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" href="#/risk/${r.id}">Open</a></td></tr>`,
  );
  const uatRows = uatList.map(
    (r) => `<tr><td><a class="ri-link-title" href="#/risk/${r.id}">${esc(r.externalKey || r.id.slice(0, 8))}</a></td><td>${esc(r.title)}</td><td>${badge(r.dataProvenance || 'uat_authorised')}</td>
      <td>${esc(r.owner || r.ownerLabel || '—')}</td><td>${badge(r.status)}</td></tr>`,
  );
  const uatSection = connected
    ? `<section class="ri-ds-panel"><h3 class="ri-ds-panel__title">Authorised UAT risks</h3>
        <p class="ri-muted">Excluded from operational dashboard metrics; open a row to view full detail and audit.</p>
        ${
          uatRows.length
            ? dataTable(['ID', 'Title', 'Provenance', 'Owner', 'Status'], uatRows)
            : '<p class="ri-muted">No authorised UAT risks in this tenant.</p>'
        }</section>`
    : '';
  const first = list[0];
  const detail = first
    ? tplRegisterDetailAside({
        title: first.title,
        idLabel: {
          href: `#/risk/${first.id}`,
          text: `${first.externalKey || first.id.slice(0, 8)} · ${first.owner || first.ownerLabel || '—'}`,
        },
        metaHtml: tplBadge(String(first.status || 'open').toLowerCase(), first.status),
        bodyHtml: `<p>Category ${esc(first.category || '—')}. Inherent ${esc(first.inherentRisk || '—')} · Residual ${esc(first.residualRisk || '—')}.</p>`,
        actionsHtml: `<a class="ri-ds-btn ri-ds-btn--primary" href="#/risk/${first.id}">Open risk</a>`,
      })
    : `<h3 class="ri-ds-panel__title">Record detail</h3>${tplEmpty({ title: 'No risk selected' })}`;
  return enterpriseRegisterShell({
    title: 'Risks',
    desc: connected
      ? 'Tenant regulatory risks · connected'
      : 'Regulatory-linked register with summary indicators, filters and record detail.',
    demo: !connected,
    banners: `${connected ? connectedCatalogueBanner(s) : ''}${connected ? connectedWorkModeBanner(s) : ''}${
      connected ? renderConnectedRiskCreateBanner() : ''
    }`,
    summaryItems: [
      ['Operational', String(list.length)],
      ['UAT / audit', String(uatList.length)],
      ['Open', String(list.filter((r) => /open|active/i.test(r.status || '')).length)],
      ['Owners', String(new Set(list.map((r) => r.owner || r.ownerLabel).filter(Boolean)).size)],
    ],
    searchId: 'risks-search',
    searchPlaceholder: 'Search risks…',
    thead: `<tr><th>ID</th><th>Title</th><th>Category</th><th>Owner</th><th>Inherent</th><th>Residual</th><th>Status</th><th>Actions</th></tr>`,
    rowsHtml: rows.join(''),
    emptyTitle: connected ? 'No operational risks for this organisation' : 'No risks for this scenario',
    detail,
    extra: uatSection,
  });
}

function viewRisk(id) {
  const r = getRisk(id);
  if (!r) return notFound('Risk', id);
  const s = getState();
  const connected = isConnectedBackendActive(s) && r._connected;
  if (connected) {
    const controls = (r.controlIds || [])
      .map((cid) => {
        const c = getControl(cid);
        const label = c?.name || c?.title || `${String(cid).slice(0, 8)}…`;
        return `<li><a href="#/control/${esc(cid)}">${esc(label)}</a> <span class="ri-muted ri-mono" title="${esc(cid)}">${esc(String(cid).slice(0, 8))}…</span></li>`;
      })
      .join('');
    const obligations = (r.obligationIds || [])
      .map((oid) => `<li><a href="#/obligation/${esc(oid)}">${esc(String(oid).slice(0, 8))}…</a></li>`)
      .join('');
    return `${connectedCatalogueBanner(s)}
      ${connectedWorkModeBanner(s)}
      ${pageHeader(r.title, r.id.slice(0, 8))}
      <p>${esc(r.description || '—')}</p>
      <dl class="ri-dl">
        <dt>Data provenance</dt><dd>${badge(r.dataProvenance || '—')}</dd>
        <dt>Lab class</dt><dd>${esc(r.labClassificationLabel || r.labClassification || '—')}</dd>
        <dt>Category</dt><dd>${esc(r.category || '—')}</dd>
        <dt>Owner</dt><dd>${esc(r.owner || '—')}</dt><dt>Status</dt><dd>${badge(r.status)}</dd>
        <dt>Inherent / residual</dt><dd>${esc(r.inherentRisk || '—')} / ${esc(r.residualRisk || '—')}</dd>
        <dt>Review date</dt><dd>${formatDate(r.reviewDate)}</dd></dl>
      ${r.sourceImpactAssessmentId ? `<p>Impact assessment: <a href="#/assessment/${esc(r.sourceImpactAssessmentId)}">${esc(String(r.sourceImpactAssessmentId).slice(0, 8))}…</a></p>` : ''}
      ${renderConnectedRiskEditPanel(id, r)}
      <section><h3>Linked obligations</h3>${obligations ? `<ul>${obligations}</ul>` : '<p class="ri-muted">No linked obligations.</p>'}</section>
      <section class="ri-panel"><h3>Linked controls</h3>${controls ? `<ul>${controls}</ul>` : '<p class="ri-muted">No linked controls.</p>'}</section>
      ${renderConnectedRiskLinkPanel(id)}
      ${renderConnectedRiskWorkflowPanel(id)}`;
  }
  let why = '';
  if (r.originatingChangeId) {
    const ch = getChange(r.originatingChangeId);
    const p = ch ? getPublication(ch.publicationId) : null;
    why = `<h3>Why does this risk exist?</h3><p>${p ? linkRecord('Publication', p.id, p.title) : ''} → ${ch ? linkRecord('Regulatory Change', ch.id, ch.id) : ''} → ${r.originatingObligationId ? linkRecord('Obligation', r.originatingObligationId, r.originatingObligationId) : ''} → ${esc(r.title)}</p>`;
  }
  return `${pageHeader(r.title, r.id)}<p>${esc(r.description)}</p>${why}
    <section><h3>Linked controls</h3><ul>${(r.controlIds || []).map((c) => `<li>${linkRecord('Control', c, c)}</li>`).join('')}</ul></section>
    ${renderTraceSection('Risk', id)}`;
}

function viewControls() {
  const s = getState();
  const connected = isConnectedBackendActive(s);
  const list = connected ? getViewControls() : scenarioFilter(s.controls);
  const uatList = connected ? getViewAuthorisedUatControls() : [];
  const rows = list.map(
    (c) => `<tr><td><a class="ri-ds-link ri-ds-link-cite ri-link-title" href="#/control/${c.id}">${esc(c.externalKey || c.id.slice(0, 8))}</a></td><td><a class="ri-ds-link ri-ds-link--compact ri-link-title" href="#/control/${c.id}">${esc(c.name)}</a></td><td>${esc(c.owner || '—')}</td>
      <td>${esc(c.frequency || '—')}</td><td>${esc(c.effectiveness || '—')}</td><td>${esc(c.testingStatus || '—')}</td>
      <td><a class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" href="#/control/${c.id}">Open</a></td></tr>`,
  );
  const uatRows = uatList.map(
    (c) => `<tr><td><a class="ri-link-title" href="#/control/${c.id}">${esc(c.externalKey || c.id.slice(0, 8))}</a></td><td>${esc(c.name)}</td><td>${badge(c.dataProvenance || 'uat_authorised')}</td>
      <td>${esc(c.owner || '—')}</td><td>${esc(c.testingStatus || '—')}</td></tr>`,
  );
  const uatSection = connected
    ? `<section class="ri-ds-panel"><h3 class="ri-ds-panel__title">Authorised UAT controls</h3>
        <p class="ri-muted">Excluded from operational dashboard counts when using <code>dataScope=operational</code>.</p>
        ${
          uatRows.length
            ? dataTable(['ID', 'Name', 'Provenance', 'Owner', 'Testing'], uatRows)
            : '<p class="ri-muted">No authorised UAT controls in this tenant.</p>'
        }</section>`
    : '';
  const first = list[0];
  const detail = first
    ? tplRegisterDetailAside({
        title: first.name,
        idLabel: { href: `#/control/${first.id}`, text: `${first.externalKey || first.id.slice(0, 8)} · ${first.owner || '—'}` },
        metaHtml: tplBadge('progress', first.testingStatus || first.effectiveness || 'Control'),
        bodyHtml: `<p>Frequency ${esc(first.frequency || '—')}. Effectiveness ${esc(first.effectiveness || '—')}.</p>`,
        actionsHtml: `<a class="ri-ds-btn ri-ds-btn--primary" href="#/control/${first.id}">Open control</a>`,
      })
    : `<h3 class="ri-ds-panel__title">Record detail</h3>${tplEmpty({ title: 'No control selected' })}`;
  return enterpriseRegisterShell({
    title: 'Controls',
    desc: connected ? 'Tenant controls · connected' : 'Control library with summary indicators, filters and record detail.',
    demo: !connected,
    banners: `${connected ? connectedCatalogueBanner(s) : ''}${connected ? connectedWorkModeBanner(s) : ''}${
      connected ? renderConnectedControlCreateBanner() : ''
    }`,
    summaryItems: [
      ['Operational', String(list.length)],
      ['UAT / audit', String(uatList.length)],
      ['Owners', String(new Set(list.map((c) => c.owner).filter(Boolean)).size)],
      ['Testing', String(list.filter((c) => c.testingStatus).length)],
    ],
    searchId: 'controls-search',
    searchPlaceholder: 'Search controls…',
    thead: `<tr><th>ID</th><th>Name</th><th>Owner</th><th>Frequency</th><th>Effectiveness</th><th>Testing</th><th>Actions</th></tr>`,
    rowsHtml: rows.join(''),
    emptyTitle: connected ? 'No operational controls for this organisation' : 'No controls for this scenario',
    detail,
    extra: uatSection,
  });
}

function viewControl(id) {
  const s = getState();
  const c = getControl(id);
  if (!c) return notFound('Control', id);
  const connected = isConnectedBackendActive(s) && c._connected;
  if (connected) {
    const risks = (c.riskIds || [])
      .map((rid) => `<li><a href="#/risk/${esc(rid)}">${esc(String(rid).slice(0, 8))}…</a></li>`)
      .join('');
    const obls = (c.obligationIds || [])
      .map((oid) => `<li><a href="#/obligation/${esc(oid)}">${esc(String(oid).slice(0, 8))}…</a></li>`)
      .join('');
    const evidence = (c.evidenceIds || [])
      .map((eid) => `<li><a href="#/evidence/${esc(eid)}">${esc(String(eid).slice(0, 8))}…</a></li>`)
      .join('');
    return `${connectedCatalogueBanner(s)}
      ${connectedWorkModeBanner(s)}
      ${pageHeader(c.name, c.id.slice(0, 8))}
      <p>${esc(c.description || '—')}</p>
      <dl class="ri-dl">
        <dt>Data provenance</dt><dd>${badge(c.dataProvenance || '—')}</dd>
        <dt>Lab class</dt><dd>${esc(c.labClassificationLabel || c.labClassification || '—')}</dd>
        <dt>Owner</dt><dd>${esc(c.owner || '—')}</dd>
        <dt>Control type</dt><dd>${esc(c.controlType || '—')}</dd>
        <dt>Frequency</dt><dd>${esc(c.frequency || '—')}</dd>
        <dt>Effectiveness</dt><dd>${esc(c.effectiveness || 'Not assessed')}</dd>
        <dt>Testing status</dt><dd>${esc(c.testingStatus || 'Not assessed')}</dd>
        <dt>Status</dt><dd>${badge(c.status)}</dd>
      </dl>
      ${renderConnectedControlEditPanel(id, c)}
      <section><h3>Linked risks</h3>${risks ? `<ul>${risks}</ul>` : '<p class="ri-muted">No linked risks.</p>'}</section>
      <section><h3>Linked obligations</h3>${obls ? `<ul>${obls}</ul>` : '<p class="ri-muted">No linked obligations.</p>'}</section>
      <section><h3>Linked evidence</h3>${evidence ? `<ul>${evidence}</ul>` : '<p class="ri-muted">No linked evidence.</p>'}</section>
      <section><h3>Assurance reviews</h3>${
        (c.assuranceReviewIds || []).length
          ? `<ul>${c.assuranceReviewIds.map((aid) => `<li><a href="#/assurance/${esc(aid)}">${esc(String(aid).slice(0, 8))}…</a></li>`).join('')}</ul>`
          : '<p class="ri-muted">No assurance reviews linked yet.</p>'
      }</section>
      ${renderConnectedControlWorkflowPanel(id)}`;
  }
  const tests = (s.controlTests || []).filter((t) => t.controlId === id);
  const testList = tests.length
    ? `<section><h3>Control tests</h3><ul>${tests.map((t) => `<li><a href="#/control-test/${esc(t.id)}">${esc(t.id)}</a> — ${badge(t.result)} (${esc(t.testPeriod)})</li>`).join('')}</ul></section>`
    : '';
  const govMeta = c.effectivenessStatus
    ? `<p>Effectiveness: ${badge(c.effectivenessStatus)} · Next review: ${formatDate(c.nextReviewDate)}</p>`
    : '';
  return `${pageHeader(c.name, c.id)}<p>${esc(c.description)}</p>${govMeta}
    <h3>Why does this control exist?</h3>
    <p class="ri-muted">Use traceability below to navigate to publication and regulatory change.</p>
    <section><h3>Obligations satisfied</h3><ul>${(c.obligationIds || []).map((o) => `<li>${linkRecord('Obligation', o, o)}</li>`).join('')}</ul></section>
    ${testList}
    ${renderControlAssurancePanel(id)}
    ${renderTraceSection('Control', id)}`;
}

function viewPolicies() {
  const s = getState();
  const connected = isConnectedBackendActive(s);
  const writes = connected && isConnectedPolicyWritesEnabled(s);
  const list = connected ? getViewPolicies() : scenarioFilter(s.policies);
  const rows = list.map(
    (p) => `<tr><td><a class="ri-link-title" href="#/policy/${p.id}">${esc(p.externalKey || p.id.slice(0, 8))}</a></td><td>${esc(p.name)}</td><td>${esc(p.owner || '—')}</td>
      <td>v${esc(p.version || '—')}</td><td>${badge(p.status)}</td><td>${formatDate(p.nextReviewDate)}</td></tr>`,
  );
  const subtitle = connected
    ? writes
      ? 'Tenant policies · connected read/write when enabled'
      : 'Tenant policies · connected read-only'
    : 'Policy register with summary indicators, filters and record detail.';
  const first = list[0];
  const detail = first
    ? tplRegisterDetailAside({
        title: first.name,
        idLabel: { href: `#/policy/${first.id}`, text: `${first.externalKey || first.id.slice(0, 8)} · ${first.owner || '—'}` },
        metaHtml: tplBadge(String(first.status || 'open').toLowerCase(), first.status),
        bodyHtml: `<p>Version ${esc(first.version || '—')}. Next review ${formatDate(first.nextReviewDate)}.</p>`,
        actionsHtml: `<a class="ri-ds-btn ri-ds-btn--primary" href="#/policy/${first.id}">Open policy</a>`,
      })
    : `<h3 class="ri-ds-panel__title">Record detail</h3>${tplEmpty({ title: 'No policy selected' })}`;
  const dsRows = list.map(
    (p) => `<tr><td><a class="ri-ds-link ri-ds-link-cite ri-link-title" href="#/policy/${p.id}">${esc(p.externalKey || p.id.slice(0, 8))}</a></td><td><a class="ri-ds-link ri-ds-link--compact ri-link-title" href="#/policy/${p.id}">${esc(p.name)}</a></td><td>${esc(p.owner || '—')}</td>
      <td>v${esc(p.version || '—')}</td><td>${tplBadge(String(p.status || 'open').toLowerCase(), p.status)}</td><td>${formatDate(p.nextReviewDate)}</td>
      <td><a class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" href="#/policy/${p.id}">Open</a></td></tr>`,
  );
  return `${enterpriseRegisterShell({
    title: 'Policies',
    desc: subtitle,
    demo: !connected,
    banners: `${connected ? connectedCatalogueBanner(s) : ''}${
      connected ? (writes ? connectedWorkModeBanner(s) : connectedReadOnlyGovernanceBanner()) : ''
    }${writes ? renderConnectedPolicyCreatePanel() : ''}`,
    summaryItems: [
      ['Policies', String(list.length)],
      ['Active', String(list.filter((p) => /active|current|approved/i.test(p.status || '')).length)],
      ['Owners', String(new Set(list.map((p) => p.owner).filter(Boolean)).size)],
      ['Due review', String(list.filter((p) => p.nextReviewDate).length)],
    ],
    searchId: 'policies-search',
    searchPlaceholder: 'Search policies…',
    thead: `<tr><th>ID</th><th>Name</th><th>Owner</th><th>Version</th><th>Status</th><th>Next review</th><th>Actions</th></tr>`,
    rowsHtml: dsRows.join(''),
    emptyTitle: connected ? 'No policies for this organisation' : 'No policies for this scenario',
    detail,
  })}`;
}

function viewPolicy(id) {
  const p = getPolicy(id);
  if (!p) return notFound('Policy', id);
  const s = getState();
  const writes = isConnectedBackendActive(s) && isConnectedPolicyWritesEnabled(s);
  if (isConnectedBackendActive(s) && p._connected) {
    return `${connectedCatalogueBanner(s)}
      ${writes ? connectedWorkModeBanner(s) : connectedReadOnlyGovernanceBanner()}
      ${pageHeader(p.name, p.id.slice(0, 8))}
      ${writes ? renderConnectedPolicyEditPanel(p) : ''}
      <dl class="ri-dl"><dt>Owner</dt><dd>${esc(p.owner || '—')}</dd><dt>Version</dt><dd>${esc(p.version || '—')}</dd>
        <dt>Status</dt><dd>${badge(p.status)}</dd><dt>Next review</dt><dd>${formatDate(p.nextReviewDate)}</dd></dl>`;
  }
  const alert = p.reviewRecommended
    ? `<div class="ri-alert">Policy review recommended — ${esc(p.reviewReason)}</div>`
    : '';
  return `${pageHeader(p.name, p.id)}${alert}
    <dl class="ri-dl"><dt>Owner</dt><dd>${esc(p.owner)}</dd><dt>Version</dt><dd>${esc(p.version)}</dd>
    <dt>Next review</dt><dd>${formatDate(p.nextReview)}</dd></dl>
    <h3>Version history (mock)</h3>
    <ul>${(p.versionHistory || []).map((v) => `<li>v${esc(v.version)} — ${formatDate(v.date)} — ${esc(v.author)}</li>`).join('')}</ul>
    ${renderTraceSection('Policy', id)}`;
}

function viewActions() {
  const s = getState();
  const connected = isConnectedBackendActive(s);
  const writes = connected && isConnectedActionWritesEnabled(s);
  const list = connected ? getViewActions() : scenarioFilter(s.actions);
  const uatList = connected ? getViewAuthorisedUatActions() : [];
  const rows = list.map((a) => {
    const cls = a.overdue || a.status === 'Overdue' ? 'ri-row--danger' : a.status === 'Due Soon' ? 'ri-row--warn' : '';
    const desc = a.description || a.title || '';
    return `<tr class="${cls}"><td><a class="ri-link-title" href="#/action/${a.id}">${esc(a.externalKey || a.id.slice(0, 8))}</a></td><td>${esc(desc)}</td>
      <td>${esc(a.sourceType || '—')}</td><td>${esc(a.owner || '—')}</td><td>${badge(a.priority || '—')}</td>
      <td>${formatDate(a.dueDate)}</td><td>${badge(a.status)}</td></tr>`;
  });
  const uatRows = uatList.map(
    (a) => `<tr><td><a class="ri-link-title" href="#/action/${a.id}">${esc(a.externalKey || a.id.slice(0, 8))}</a></td><td>${esc(a.title || a.description || '')}</td><td>${badge(a.dataProvenance || 'uat_authorised')}</td>
      <td>${esc(a.owner || '—')}</td><td>${formatDate(a.dueDate)}</td><td>${badge(a.status)}</td></tr>`,
  );
  const uatSection = connected
    ? `<section class="ri-panel"><h2>Authorised UAT remediation actions</h2>
        <p class="ri-muted">Excluded from operational governance metrics when <code>dataScope=operational</code>.</p>
        ${
          uatRows.length
            ? dataTable(['ID', 'Title', 'Provenance', 'Owner', 'Due', 'Status'], uatRows)
            : '<p class="ri-muted">No authorised UAT actions in this tenant yet.</p>'
        }</section>`
    : '';
  const first = list[0];
  const detail = first
    ? tplRegisterDetailAside({
        title: first.description || first.title || first.externalKey || first.id,
        idLabel: { href: `#/action/${first.id}`, text: `${first.externalKey || first.id.slice(0, 8)} · ${first.owner || 'Unassigned'}` },
        metaHtml: `${tplBadge(String(first.priority || 'med').toLowerCase(), first.priority || '—')}${tplBadge(String(first.status || 'open').toLowerCase().replace(/\s+/g, '-'), first.status || '—')}`,
        bodyHtml: `<p>Due ${formatDate(first.dueDate)}. Source ${esc(first.sourceType || '—')}. Open the action for assignment, evidence and workflow controls.</p>`,
        actionsHtml: `<a class="ri-ds-btn ri-ds-btn--primary" href="#/action/${first.id}">Open action</a>`,
      })
    : '';
  return tplEnterpriseRegisterPage({
    title: 'Issues & Actions',
    desc: connected
      ? writes
        ? 'Remediation register with summary indicators, filters, record detail and workflow actions · connected read/write.'
        : 'Remediation register with summary indicators, filters and record detail · connected read-only.'
      : 'Remediation register with summary indicators, filters, record detail and action workflows.',
    demo: !connected,
    banners: `${connected ? connectedCatalogueBanner(s) : ''}${connected ? (writes ? connectedWorkModeBanner(s) : connectedReadOnlyGovernanceBanner()) : ''}${writes ? renderConnectedActionCreateBanner() : ''}`,
    summaryItems: [
      ['Total', String(list.length)],
      ['Overdue', String(list.filter((a) => a.overdue || a.status === 'Overdue').length)],
      ['High priority', String(list.filter((a) => a.priority === 'High').length)],
      ['UAT / audit', String(uatList.length)],
    ],
    toolbar: tplSearch({ id: 'issues-search', placeholder: 'Search issues…', ariaLabel: 'Search issues', compact: true }),
    thead: `<tr><th>ID</th><th>Description</th><th>Source</th><th>Owner</th><th>Priority</th><th>Due</th><th>Status</th></tr>`,
    tbody: rows.join(''),
    emptyTitle: connected ? 'No operational actions for this organisation' : 'No actions for this scenario',
    detailHtml: detail,
    paginationMeta: `Showing 1–${rows.length} of ${rows.length} actions`,
    extra: uatSection,
  });
}

function viewAction(id) {
  const a = getAction(id);
  if (!a) return notFound('Action', id);
  const s = getState();
  const writes = isConnectedActionWritesEnabled(s);
  if (isConnectedBackendActive(s) && a._connected) {
    const obligations = (a.obligationIds || [])
      .map((oid) => `<li><a href="#/obligation/${esc(oid)}">${esc(String(oid).slice(0, 8))}…</a></li>`)
      .join('');
    const controls = (a.controlIds || [])
      .map((cid) => {
        const c = getControl(cid);
        const label = c?.name || c?.title || `${String(cid).slice(0, 8)}…`;
        return `<li><a href="#/control/${esc(cid)}">${esc(label)}</a></li>`;
      })
      .join('');
    return `${connectedCatalogueBanner(s)}
      ${writes ? connectedWorkModeBanner(s) : connectedReadOnlyGovernanceBanner()}
      ${entityHero(a.id.slice(0, 8), a.title || a.description, [
        { label: 'Status', value: a.status, badge: true },
        { label: 'Priority', value: a.priority || '—', badge: true },
        { label: 'Owner', value: a.owner || '—' },
        { label: 'Due', value: formatDate(a.dueDate) },
        { label: 'Provenance', value: a.dataProvenance || '—', badge: true },
      ])}
      <dl class="ri-dl">
        <dt>Lab class</dt><dd>${esc(a.labClassificationLabel || a.labClassification || '—')}</dd>
        <dt>Description</dt><dd>${esc(a.description || '—')}</dd>
      </dl>
      <section><h3>Linked obligations</h3>${obligations ? `<ul>${obligations}</ul>` : '<p class="ri-muted">No linked obligations.</p>'}</section>
      <section><h3>Linked controls</h3>${controls ? `<ul>${controls}</ul>` : '<p class="ri-muted">No linked controls.</p>'}</section>
      ${writes ? renderConnectedActionEditPanel(id, a) : '<p class="ri-muted">Assignment and status changes are disabled when action writes are off.</p>'}
      ${renderConnectedActionWorkflowPanel(id)}`;
  }
  return `${entityHero(a.id, a.description, [
      { label: 'Status', value: a.status, badge: true },
      { label: 'Priority', value: a.priority, badge: true },
      { label: 'Owner', value: personName(s, a.ownerId) || a.owner },
      { label: 'Due', value: formatDate(a.dueDate) },
    ], [
      { label: 'Regulatory Intelligence', href: '#/dashboard' },
      { label: 'Issues & Actions', href: '#/issues' },
      { label: a.id },
    ])}
    <dl class="ri-dl"><dt>Owner</dt><dd>${esc(personName(s, a.ownerId) || a.owner)}</dd><dt>Source</dt><dd>${esc(a.sourceType)} ${esc(a.sourceId || '')}</dd>
    <dt>Due</dt><dd>${formatDate(a.dueDate)}</dd><dt>Status</dt><dd>${badge(a.status)}</dd></dl>
    <div class="ri-form ri-form--inline" data-action-assign="${esc(id)}">
      <label>Reassign to <select data-action-owner>${(s.people || []).map((p) => `<option value="${esc(p.id)}"${p.id === a.ownerId ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
      <label>Due date <input type="date" data-action-due value="${esc(a.dueDate || '')}" /></label>
      <button type="button" class="ri-btn ri-btn--sm ri-btn--primary" data-save-action-assign>Save assignment</button>
    </div>
    <label>Update status
      <select id="action-status" data-action-id="${esc(id)}">
        ${['Not Started', 'In Progress', 'Complete', 'Blocked', 'Overdue'].map((st) => `<option${st === a.status ? ' selected' : ''}>${st}</option>`).join('')}
      </select>
    </label>
    <button type="button" class="ri-btn ri-btn--primary" data-save-action-status>Save status</button>
    <section><h3>Evidence</h3><ul>${(a.evidenceIds || []).map((e) => `<li>${linkRecord('Evidence', e, e)}</li>`).join('') || '<li class="ri-muted">None linked</li>'}</ul></section>
    ${renderTraceSection('Action', id)}`;
}

function viewEvidenceList() {
  const s = getState();
  const connected = isConnectedBackendActive(s);
  const writes = connected && isConnectedEvidenceWritesEnabled(s);
  const list = connected ? getViewEvidence() : scenarioFilter(s.evidence);
  const uatList = connected ? getViewAuthorisedUatEvidence() : [];
  const rows = list.map(
    (e) => `<tr><td><a class="ri-link-title" href="#/evidence/${e.id}">${esc(e.externalKey || e.id.slice(0, 8))}</a></td><td>${esc(e.title || e.fileName || '—')}</td>
      <td>${esc(e.evidenceType || '—')}</td><td>${formatDate(e.createdAt || e.uploadedDate)}</td><td>${connected ? badge(e.dataProvenance || 'operational') : badge(e.approvalStatus)}</td></tr>`,
  );
  const uatRows = uatList.map(
    (e) => `<tr><td><a class="ri-link-title" href="#/evidence/${e.id}">${esc(e.id.slice(0, 8))}</a></td><td>${esc(e.title || '—')}</td>
      <td>${esc(e.evidenceType || '—')}</td><td>${badge(e.dataProvenance || 'uat_authorised')}</td><td>${formatDate(e.createdAt)}</td></tr>`,
  );
  const uatSection = connected
    ? `<section class="ri-panel"><h2>Authorised UAT evidence</h2>
        <p class="ri-muted">Excluded from operational governance metrics when <code>dataScope=operational</code>.</p>
        ${
          uatRows.length
            ? dataTable(['ID', 'Title', 'Type', 'Provenance', 'Recorded'], uatRows)
            : '<p class="ri-muted">No authorised UAT evidence in this tenant yet.</p>'
        }</section>`
    : '';
  const first = list[0];
  const detail = first
    ? tplRegisterDetailAside({
        title: first.title || first.fileName || first.externalKey || first.id,
        idLabel: { href: `#/evidence/${first.id}`, text: `${first.externalKey || first.id.slice(0, 8)} · ${first.evidenceType || 'Evidence'}` },
        metaHtml: connected
          ? tplBadge('approved', first.dataProvenance || 'operational')
          : tplBadge(String(first.approvalStatus || 'pending').toLowerCase().replace(/\s+/g, '-'), first.approvalStatus || 'Pending'),
        bodyHtml: `<p>Recorded ${formatDate(first.createdAt || first.uploadedDate)}. Open the evidence record for lineage, versions and approval actions.</p>`,
        actionsHtml: `<a class="ri-ds-btn ri-ds-btn--primary" href="#/evidence/${first.id}">Open evidence</a>`,
      })
    : '';
  return tplEnterpriseRegisterPage({
    title: 'Evidence',
    desc: connected
      ? writes
        ? 'Evidence register with filters, provenance badges and record detail · connected read/write.'
        : 'Evidence register with filters, provenance badges and record detail · connected read-only.'
      : 'Evidence register with filters, approval status and record detail.',
    demo: !connected,
    banners: `${connected ? connectedCatalogueBanner(s) : ''}${connected ? (writes ? connectedWorkModeBanner(s) : connectedReadOnlyGovernanceBanner()) : ''}${writes ? renderConnectedEvidenceCreatePanel() : ''}`,
    summaryItems: [
      ['Total', String(list.length)],
      ['Types', String(new Set(list.map((e) => e.evidenceType).filter(Boolean)).size)],
      ['UAT / audit', String(uatList.length)],
      ['With links', String(list.filter((e) => e.controlId || e.actionId || e.obligationId).length)],
    ],
    toolbar: tplSearch({ id: 'evidence-search', placeholder: 'Search evidence…', ariaLabel: 'Search evidence', compact: true }),
    thead: `<tr><th>ID</th><th>Title</th><th>Type</th><th>Date</th><th>Provenance</th></tr>`,
    tbody: rows.join(''),
    emptyTitle: connected ? 'No operational evidence for this organisation' : 'No evidence for this scenario',
    detailHtml: detail,
    paginationMeta: `Showing 1–${rows.length} of ${rows.length} evidence items`,
    extra: uatSection,
  });
}

function viewEvidenceDetail(id) {
  const s = getState();
  const connectedActive = isConnectedBackendActive(s);
  const e = getEvidence(id);
  if (connectedActive && !e) {
    return `${connectedCatalogueBanner(s)}
      ${connectedReadOnlyGovernanceBanner(s)}
      <p class="ri-muted" data-connected-evidence-loading="true">Loading tenant evidence from staging…</p>`;
  }
  if (!e) return notFound('Evidence', id);
  if (connectedActive && e._connected) {
    const writes = isConnectedEvidenceWritesEnabled(s);
    return `${connectedCatalogueBanner(s)}
      ${writes ? connectedWorkModeBanner(s) : connectedReadOnlyGovernanceBanner(s)}
      ${pageHeader(e.title || e.id.slice(0, 8), e.id.slice(0, 8))}
      <dl class="ri-dl"><dt>Type</dt><dd>${esc(e.evidenceType)}</dd>
        <dt>Provenance</dt><dd>${badge(e.dataProvenance || e.labClassification || '—')}</dt>
        <dt>Lab class</dt><dd>${esc(e.labClassificationLabel || '—')}</dd>
        <dt>Source hash</dt><dd class="ri-mono">${esc(e.sourceHash || '—')}</dd>
        <dt>Recorded</dt><dd>${formatDate(e.createdAt)}</dd></dl>
      ${writes ? renderConnectedEvidenceLinkPanel(id, e) : ''}
      ${renderConnectedEvidenceVersionsPanel(e)}
      ${writes ? renderConnectedEvidenceUploadPanel(id) : ''}
      ${renderConnectedEvidenceWorkflowPanel(id)}`;
  }
  return `${pageHeader(e.fileName, e.id)}
    <p class="ri-muted">DEMO — no real file storage</p>
    <dl class="ri-dl">
      <dt>Type</dt><dd>${esc(e.evidenceType)}</dd>
      <dt>Uploaded by</dt><dd>${esc(e.uploadedBy)}</dd>
      <dt>Control</dt><dd>${e.controlId ? linkRecord('Control', e.controlId, e.controlId) : '—'}</dd>
      <dt>Action</dt><dd>${e.actionId ? linkRecord('Action', e.actionId, e.actionId) : '—'}</dd>
      <dt>Obligation</dt><dd>${e.obligationId ? linkRecord('Obligation', e.obligationId, e.obligationId) : '—'}</dd>
      <dt>Regulation</dt><dd>${e.publicationId ? linkRecord('Publication', e.publicationId, e.publicationId) : '—'}</dd>
    </dl>
    <p>Assurance: ${badge(getEvidenceAssuranceStatus(e))}</p>
    ${renderEvidenceAssurancePanel(id)}
    <div class="ri-form__actions" data-evidence-id="${esc(id)}">
      <button type="button" class="ri-btn ri-btn--primary" data-evidence-accept>Accept evidence</button>
      <button type="button" class="ri-btn ri-btn--ghost" data-evidence-reject>Reject</button>
    </div>
    <button type="button" class="ri-btn ri-btn--ghost" data-proto-toast="Mock preview opened">Preview / Open</button>
    <h3>Supports</h3>
    <p>Evidence → Action → Control → Obligation → Regulation (navigate via links above)</p>
    ${renderTraceSection('Evidence', id)}`;
}

function horizonEventDates(pub) {
  return [pub.consultationDeadline, pub.effectiveDate].filter(Boolean);
}

function pubMatchesHorizonWindow(pub, windowDays) {
  return horizonEventDates(pub).some((d) => isWithinForwardDateWindow(d, windowDays));
}

function horizonTopicCounts(publications) {
  const counts = new Map();
  for (const p of publications) {
    const topic = String(p.topic || p.publicationType || 'Uncategorised').trim();
    counts.set(topic, (counts.get(topic) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
}

function viewWatchlists() {
  const s = getState();
  if (!isConnectedBackendActive(s)) {
    const demoRows = [
      ['FCA Consumer Duty', 'Theme', 'Active', 'Weekly'],
      ['PRA operational resilience', 'Regulator', 'Active', 'Daily'],
      ['Outsourcing / TPR', 'Topic', 'Paused', 'Monthly'],
    ]
      .map(
        ([name, kind, status, cadence]) =>
          `<tr><td><a class="ri-ds-link ri-ds-link--title ri-link-title" href="#/library">${esc(name)}</a></td><td>${esc(kind)}</td><td>${tplBadge(status === 'Active' ? 'approved' : 'pending', status)}</td><td>${esc(cadence)}</td></tr>`,
      )
      .join('');
    return tplEnterpriseRegisterPage({
      title: 'Watchlists',
      desc: 'Premium watchlist register with filters, status badges and linked catalogue navigation.',
      demo: true,
      summaryItems: [
        ['Watchlists', '3'],
        ['Active', '2'],
        ['Paused', '1'],
        ['Cadences', '3'],
      ],
      toolbar: tplSearch({ id: 'watchlists-search', placeholder: 'Search watchlists…', ariaLabel: 'Search watchlists', compact: true }),
      thead: `<tr><th>Name</th><th>Type</th><th>Status</th><th>Cadence</th></tr>`,
      tbody: demoRows,
      detailHtml: tplRegisterDetailAside({
        title: 'FCA Consumer Duty',
        idLabel: { href: '#/library', text: 'Theme watchlist · DEMO' },
        metaHtml: tplBadge('approved', 'Active'),
        bodyHtml: '<p>Demonstration watchlist for local structural review. Connected mode loads tenant watchlists from staging.</p>',
        actionsHtml: '<a class="ri-ds-btn ri-ds-btn--primary" href="#/library">Open library</a>',
      }),
      paginationMeta: 'Showing 1–3 of 3 demonstration watchlists',
    });
  }
  const ready = assertConnectedCatalogueReady(s);
  if (!ready.ok) return ready.html;
  return tplEnterpriseRegisterPage({
    title: 'Watchlists',
    desc: 'Tenant watchlists with filters and linked catalogue records · connected.',
    demo: false,
    banners: connectedCatalogueBanner(s),
    summaryItems: [
      ['Mode', 'Connected'],
      ['Catalogue', 'Ready'],
      ['Scope', 'Tenant'],
      ['Writes', 'Per policy'],
    ],
    primaryHtml: renderConnectedWatchlistsShell(),
    detailHtml: `<h3 class="ri-ds-panel__title">Watchlist detail</h3><p class="ri-muted">Select a connected watchlist row to inspect criteria and linked publications.</p>`,
  });
}

function viewConsultationTracker() {
  const s = getState();
  if (!isConnectedBackendActive(s)) {
    const demoRows = [
      ['CP26/38 Financial crime controls', 'FCA', 'Open', '2026-12-18'],
      ['CP26/12 Operational resilience', 'PRA', 'Responded', '2026-11-02'],
      ['GC26/4 Fair value assessments', 'FCA', 'Closed', '2026-09-30'],
    ]
      .map(
        ([title, reg, status, due]) =>
          `<tr><td><a class="ri-ds-link ri-ds-link--title ri-link-title" href="#/library">${esc(title)}</a></td><td>${esc(reg)}</td><td>${tplBadge(status === 'Open' ? 'progress' : status === 'Responded' ? 'approved' : 'default', status)}</td><td>${esc(due)}</td></tr>`,
      )
      .join('');
    return tplEnterpriseRegisterPage({
      title: 'Consultation Tracker',
      desc: 'Consultation register with deadlines, response status and linked publication navigation.',
      demo: true,
      summaryItems: [
        ['Consultations', '3'],
        ['Open', '1'],
        ['Responded', '1'],
        ['Closed', '1'],
      ],
      toolbar: tplSearch({ id: 'consultations-search', placeholder: 'Search consultations…', ariaLabel: 'Search consultations', compact: true }),
      thead: `<tr><th>Consultation</th><th>Regulator</th><th>Status</th><th>Deadline</th></tr>`,
      tbody: demoRows,
      detailHtml: tplRegisterDetailAside({
        title: 'CP26/38 Financial crime controls',
        idLabel: { href: '#/library', text: 'FCA · Open · DEMO' },
        metaHtml: tplBadge('progress', 'Open'),
        bodyHtml: '<p>Demonstration consultation tracker row for local structural review. Connected mode loads tenant consultations from staging.</p>',
        actionsHtml: '<a class="ri-ds-btn ri-ds-btn--primary" href="#/library">Open library</a>',
      }),
      paginationMeta: 'Showing 1–3 of 3 demonstration consultations',
    });
  }
  const ready = assertConnectedCatalogueReady(s);
  if (!ready.ok) return ready.html;
  return tplEnterpriseRegisterPage({
    title: 'Consultation Tracker',
    desc: 'Tenant consultation tracker with deadlines and response status · connected.',
    demo: false,
    banners: connectedCatalogueBanner(s),
    summaryItems: [
      ['Mode', 'Connected'],
      ['Catalogue', 'Ready'],
      ['Scope', 'Tenant'],
      ['Source', 'Staging'],
    ],
    primaryHtml: renderConnectedConsultationsShell(),
    detailHtml: `<h3 class="ri-ds-panel__title">Consultation detail</h3><p class="ri-muted">Select a connected consultation to inspect deadlines, ownership and response status.</p>`,
  });
}

function viewHorizon() {
  const s = getState();
  if (isConnectedBackendActive(s)) {
    const ready = assertConnectedCatalogueReady(s);
    if (!ready.ok) return ready.html;
    const defaultWindow = 90;
    const upcoming = getViewPublications().filter((p) => pubMatchesHorizonWindow(p, defaultWindow));
    const topics = horizonTopicCounts(getViewPublications());
    const topicsHtml = topics.length
      ? `<section class="ri-ds-panel"><h3 class="ri-ds-panel__title">Emerging themes (deterministic)</h3>
          <p class="ri-muted">Topic labels from catalogue records — not AI trend analysis.</p>
          <ul class="ri-list-compact">${topics.map(([t, n]) => `<li>${esc(t)} · ${n} publication(s)</li>`).join('')}</ul></section>`
      : '';
    const listHtml = upcoming.length
      ? upcoming
          .map((p) => {
            const dates = horizonEventDates(p).filter((d) => isWithinForwardDateWindow(d, defaultWindow));
            return `<li data-horizon-item data-horizon-dates="${esc(dates.join(','))}"><a class="ri-ds-link ri-ds-link--title" href="#/publication/${p.id}">${esc(p.regulator)} — ${esc(p.title)}</a> · Consultation ${formatDate(p.consultationDeadline)} · Effective ${formatDate(p.effectiveDate)}</li>`;
          })
          .join('')
      : '<li class="ri-muted">No catalogue publications with forward dates in this window.</li>';
    return tplIntelligenceOverviewPage({
      title: 'Horizon Overview',
      desc: 'Forward-looking catalogue window with themes and publication dates · connected read-only.',
      demo: false,
      banners: connectedCatalogueBanner(s),
      summaryItems: [
        ['Window', `${defaultWindow}d`],
        ['Upcoming', String(upcoming.length)],
        ['Themes', String(topics.length)],
        ['Mode', 'Connected'],
      ],
      bodyHtml: `${topicsHtml}<p class="ri-muted" id="horizon-window-count">${upcoming.length} publication(s) with dates in the next ${defaultWindow} days</p>
        <ul class="ri-list-compact" id="horizon-event-list">${listHtml}</ul>
        <p><a class="ri-ds-link ri-ds-link--nav" href="#/library">Publications Library</a></p>`,
      asideHtml: `<h3 class="ri-ds-panel__title">Horizon guidance</h3><p class="ri-muted">Shows publication consultation and effective dates from the staging catalogue. FORGENIQ Outlook narrative and demo confidence scores are not shown in Connected mode.</p>`,
    });
  }
  const defaultWindow = 90;
  const upcoming = scenarioFilter(s.publications).filter((p) => pubMatchesHorizonWindow(p, defaultWindow));
  return tplIntelligenceOverviewPage({
    title: 'Horizon Scanning',
    desc: 'Forward-looking regulatory view with premium window controls and publication timelines.',
    demo: true,
    summaryItems: [
      ['Window', `${defaultWindow}d`],
      ['Upcoming', String(upcoming.length)],
      ['Confidence', `${s.horizonOutlook?.confidence ?? '—'}%`],
      ['From', formatDate(DEMO_TODAY)],
    ],
    toolbar: `${tplSelectNative({
      id: 'horizon-window',
      label: 'Window',
      options: [
        { value: '30', label: '30 days' },
        { value: '90', label: '90 days' },
        { value: '180', label: '6 months' },
        { value: '365', label: '12 months' },
      ],
      value: '90',
    })}
      ${tplBtn('Month', { variant: 'secondary', attrs: 'data-horizon-view="month" class="ri-ds-btn ri-ds-btn--secondary is-active"' })}
      ${tplBtn('Quarter', { variant: 'secondary', attrs: 'data-horizon-view="quarter"' })}
      ${tplBtn('Year', { variant: 'secondary', attrs: 'data-horizon-view="year"' })}`,
    bodyHtml: `<div class="ri-ds-panel" style="margin:0;border:0;background:transparent;padding:0"><h3 class="ri-ds-panel__title">FORGENIQ Outlook</h3><p>${esc(s.horizonOutlook.summary)}</p>
      <p class="ri-muted">Confidence ${s.horizonOutlook.confidence}% · Window from ${formatDate(DEMO_TODAY)}</p></div>
      <p class="ri-muted" id="horizon-window-count">${upcoming.length} publication(s) with dates in the next ${defaultWindow} days</p>
      <ul class="ri-list-compact" id="horizon-event-list">
        ${upcoming
          .map((p) => {
            const dates = horizonEventDates(p).filter((d) => isWithinForwardDateWindow(d, defaultWindow));
            return `<li data-horizon-item data-horizon-dates="${esc(dates.join(','))}"><a class="ri-ds-link ri-ds-link--title" href="#/publication/${p.id}">${esc(p.regulator)} — ${esc(p.title)}</a> · Consultation ${formatDate(p.consultationDeadline)} · Effective ${formatDate(p.effectiveDate)}</li>`;
          })
          .join('')}
      </ul>`,
    asideHtml: `<h3 class="ri-ds-panel__title">Navigate</h3>
      <div class="ri-ds-btn-row" style="flex-direction:column;align-items:stretch">
        <a class="ri-ds-btn ri-ds-btn--secondary" href="#/calendar">Regulatory Calendar</a>
        <a class="ri-ds-btn ri-ds-btn--secondary" href="#/library">Publications</a>
        <a class="ri-ds-btn ri-ds-btn--secondary" href="#/feed">Regulatory Feed</a>
      </div>`,
  });
}

function viewLibrary() {
  const s = getState();
  const connected = isConnectedBackendActive(s);
  const pubs = getViewPublications();
  const demo = isPresentationModeRequested() || !connected;
  const fcaCount = pubs.filter((p) => String(p.regulator || '').toUpperCase() === 'FCA').length;
  const praCount = pubs.filter((p) => String(p.regulator || '').toUpperCase() === 'PRA').length;
  const guidanceCount = pubs.filter((p) => /guidance/i.test(p.publicationType || p.display?.publicationType || '')).length;
  const cards = pubs
    .map((p) => {
      const search = libraryPublicationSearchText(p);
      if (connected) {
        const c = connectedLibraryRowCells(p);
        if (!c) {
          return `<article class="ri-ds-pub-card" data-library-row data-library-card data-search="${esc(search)}"><p class="ri-muted">Missing display mapping for ${esc(p.id)}</p></article>`;
        }
        return tplPubCard({
          id: p.id,
          regulator: p.regulator,
          type: c.publicationType,
          title: p.title,
          summary: p.summary || p.display?.classification || c.topic || '',
          statusHtml: tplBadge(c.status === 'Current' ? 'verified' : 'progress', c.status),
          published: typeof c.published === 'string' ? c.published.replace(/<[^>]+>/g, '') : String(c.published || ''),
          href: `#/publication/${p.id}`,
          searchText: search,
          metaExtra: `<span class="ri-ds-link-meta" style="margin:0">${esc(c.reference)} · v${esc(c.version)}</span>${c.fixtureNote || ''}`,
          actions: `${peekButton('publication', p.id, p.title)}<a class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" href="#/publication/${p.id}">Open</a>`,
        });
      }
      const status = p.workflowStatus === 'Complete' ? 'Current' : p.workflowStatus || 'Changed';
      return tplPubCard({
        id: p.id,
        regulator: p.regulator,
        type: p.publicationType,
        title: p.title,
        summary: p.aiSummary || p.summary || p.topic || '',
        statusHtml: tplBadge(status === 'Current' ? 'verified' : 'open', status),
        published: formatDate(p.publishedDate),
        href: `#/publication/${p.id}`,
        searchText: search,
        metaExtra: `<span class="ri-ds-link-meta" style="margin:0">${esc(p.reference || '—')}</span>`,
        actions: `${peekButton('publication', p.id, p.title)}<a class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" href="#/publication/${p.id}">Open</a>`,
      });
    })
    .join('');
  return `<div class="ri-terminal" data-ri-terminal="publications" data-tpl="intelligence-library">
    ${tplPageHead({
      kicker: 'Intelligence Library',
      title: 'Publications',
      desc: connected
        ? 'Regulatory publication library with premium search, regulator filters and record detail. Catalogue · connected read-only.'
        : 'Regulatory publication library with premium search, regulator filters, metadata and record actions.',
      demo,
    })}
    ${connected ? connectedCatalogueBanner(s) : ''}
    ${tplToolbar(`
      ${tplSearch({ id: 'library-search', placeholder: 'Search publications…', ariaLabel: 'Search publications', attrs: 'aria-controls="library-card-grid"', full: true })}
      ${tplSelectNative({
        id: 'library-filter-type',
        label: 'Publication type',
        options: [
          { value: '', label: 'All types' },
          { value: 'guidance', label: 'Guidance' },
          { value: 'policy', label: 'Policy Statement' },
          { value: 'handbook', label: 'Handbook' },
        ],
        attrs: 'data-library-type-filter',
      })}
      ${tplBtn(`${dsIcons.filter} Advanced`, { variant: 'secondary', attrs: 'type="button" disabled title="Advanced filters retained for connected workflows"' })}
    `)}
    ${tplFilterChips(
      [
        { id: 'ALL', label: 'All', count: pubs.length },
        { id: 'FCA', label: 'FCA', count: fcaCount },
        { id: 'PRA', label: 'PRA', count: praCount },
        { id: 'GUIDANCE', label: 'Guidance', count: guidanceCount },
      ],
      'ALL',
      'data-library-reg-filter',
    )}
    <p class="ri-muted" id="library-search-count" aria-live="polite">${pubs.length} publication(s) in catalogue</p>
    ${
      pubs.length
        ? `${tplPubGrid(`<div id="library-card-grid">${cards}</div>`)}
           ${tplPagination({ meta: `Showing 1–${pubs.length} of ${pubs.length} publications`, page: 1 })}`
        : tplEmpty({
            title: connected ? 'No publications in staging catalogue' : 'No publications for this scenario',
            hint: 'Adjust filters or scenario selection.',
          })
    }
  </div>`;
}

function viewCalendar() {
  const s = getState();
  if (isConnectedBackendActive(s)) {
    // Tenant deadlines come from GET /api/ri-lab/calendar; demo calendar seed data stays hidden in Connected mode.
    return `${pageHeader('Regulatory Calendar', 'Connected tenant calendar')}
      ${connectedCatalogueBanner(s)}
      ${renderConnectedCalendarShell()}`;
  }
  const defaultWindow = 90;
  const events = [...filterCalendarEvents(s.calendarEvents)]
    .filter((e) => isWithinForwardDateWindow(e.date, defaultWindow))
    .sort((a, b) => a.date.localeCompare(b.date));
  const listHtml = events
    .map(
      (e) => `<div class="ri-ds-link-row" data-cal-item data-cal-date="${esc(e.date)}">
        <a class="ri-ds-link ri-ds-link--compact ri-link-title" href="${linkHref(e)}">${esc(e.title)}</a>
        <span class="ri-ds-link-meta">${formatDate(e.date)} · ${esc(e.kind)}</span>
      </div>`,
    )
    .join('');
  return `<div data-tpl="calendar-workspace">
    ${tplPageHead({
      kicker: 'Calendar Workspace',
      title: 'Regulatory Calendar',
      desc: 'Month and list views, premium date controls, regulator filters and deadline indicators.',
      demo: true,
    })}
    ${tplToolbar(`
      ${tplSegment(
        [
          { id: 'month', label: 'Month' },
          { id: 'list', label: 'List' },
        ],
        'list',
        'data-cal-view-mode',
      )}
      ${tplSelectNative({
        id: 'cal-window',
        label: 'Window',
        value: '90',
        options: [
          { value: '30', label: '30 days' },
          { value: '90', label: '90 days' },
          { value: '180', label: '6 months' },
          { value: '365', label: '12 months' },
        ],
      })}
      ${tplSelectNative({
        id: 'cal-reg',
        label: 'Regulator',
        options: [
          { value: '', label: 'All regulators' },
          { value: 'FCA', label: 'FCA' },
          { value: 'PRA', label: 'PRA' },
        ],
      })}
      ${tplBtn(dsIcons.chevronLeft, { variant: 'secondary', attrs: 'aria-label="Previous period" disabled' })}
      ${tplBtn(dsIcons.chevronRight, { variant: 'secondary', attrs: 'aria-label="Next period" disabled' })}
    `)}
    ${tplPanel({
      title: `Forward window · ${events.length} event(s) from ${formatDate(DEMO_TODAY)}`,
      body: events.length
        ? `<div class="ri-ds-link-list" id="cal-event-list">${listHtml}</div>`
        : tplEmpty({ title: 'No events in this window', hint: 'Widen the calendar window or change scenario.' }),
    })}
  </div>`;
}

function viewReports() {
  const s = getState();
  if (isConnectedBackendActive(s)) {
    const pdfUrl = boardPdfExportUrl(s);
    return tplAdministrationPage({
      title: 'Reports & Audit',
      desc: 'Structured reporting panels and production exports · connected tenant.',
      demo: false,
      banners: `${connectedCatalogueBanner(s)}${connectedReadOnlyGovernanceBanner(s)}${renderConnectedReportingPeriodSelector()}`,
      panelsHtml: `
        <section class="ri-ds-panel">
          <h3 class="ri-ds-panel__title">Production report exports</h3>
          <ul class="ri-report-list">
            <li><a class="ri-ds-link ri-ds-link--title" href="#/reports/executive"><strong>Executive Summary</strong></a> — tenant metrics JSON via API</li>
            <li><a class="ri-ds-link ri-ds-link--title" href="#/reports/board"><strong>Board / Executive Report</strong></a> — connected summary</li>
            <li><a class="ri-ds-link ri-ds-link--title" href="${esc(pdfUrl)}" download><strong>Board report PDF</strong></a> — generated from tenant data</li>
            <li><a class="ri-ds-link ri-ds-link--title" href="#/reports/governance"><strong>Governance &amp; assurance</strong></a></li>
            <li><a class="ri-ds-link ri-ds-link--title" href="#/assurance"><strong>Regulatory Assurance dashboard</strong></a></li>
            <li><a class="ri-ds-link ri-ds-link--title" href="#/ai-governance"><strong>AI Governance register</strong></a></li>
            <li><a class="ri-ds-link ri-ds-link--title" href="#/audit"><strong>Audit trail</strong></a></li>
          </ul>
        </section>
        <section class="ri-ds-panel">
          <h3 class="ri-ds-panel__title">Notes</h3>
          <p class="ri-muted">Pipeline, exposure, implementation, period-change and assurance matrix sub-reports remain Design Lab demonstrations — export buttons are disabled in connected mode.</p>
          <a class="ri-ds-btn ri-ds-btn--secondary" href="#/audit">Open Audit Trail</a>
        </section>`,
    });
  }
  const reports = [
    'New Regulatory Changes',
    'Applicability',
    'Impact Assessments',
    'Obligations',
    'High-Priority Obligations',
    'Overdue Actions',
    'Implementation Readiness',
    'Control Coverage',
    'Policy Coverage',
    'Upcoming Deadlines',
  ];
  return tplAdministrationPage({
    title: 'Reports & Audit',
    desc: 'Structured reporting panels with mock exports and management report navigation.',
    demo: true,
    panelsHtml: `
      <section class="ri-ds-panel">
        <h3 class="ri-ds-panel__title">Mock exports</h3>
        <ul class="ri-report-list">
          ${reports
            .map(
              (r) => `<li><strong>${esc(r)}</strong>
            <button type="button" class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" data-export="pdf">PDF</button>
            <button type="button" class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" data-export="xlsx">Excel</button>
            <button type="button" class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" data-export="csv">CSV</button>
          </li>`,
            )
            .join('')}
        </ul>
        <p class="ri-muted">Export buttons show prototype toast only.</p>
      </section>
      <section class="ri-ds-panel">
        <h3 class="ri-ds-panel__title">Management reports</h3>
        <ul class="ri-report-list">
          <li><a class="ri-ds-link ri-ds-link--title" href="#/reports/pipeline"><strong>Regulatory Change Pipeline</strong></a></li>
          <li><a class="ri-ds-link ri-ds-link--title" href="#/reports/exposure"><strong>Regulatory Exposure</strong></a></li>
          <li><a class="ri-ds-link ri-ds-link--title" href="#/reports/implementation"><strong>Implementation Status</strong></a></li>
          <li><a class="ri-ds-link ri-ds-link--title" href="#/reports/dates"><strong>Upcoming Regulatory Dates</strong></a></li>
          <li><a class="ri-ds-link ri-ds-link--title" href="#/reports/executive"><strong>Executive Summary</strong></a></li>
          <li><a class="ri-ds-link ri-ds-link--title" href="#/reports/board"><strong>Board / Executive Report</strong></a></li>
          <li><a class="ri-ds-link ri-ds-link--title" href="#/assurance"><strong>Regulatory Assurance dashboard</strong></a></li>
          <li><a class="ri-ds-link ri-ds-link--title" href="#/ai-governance"><strong>AI Governance register</strong></a></li>
        </ul>
        <a class="ri-ds-btn ri-ds-btn--secondary" href="#/audit">Open Audit Trail</a>
      </section>`,
  });
}

function viewAudit() {
  const s = getState();
  const connected = isConnectedBackendActive(s);
  if (connected) {
    return tplAdministrationPage({
      title: 'Audit Trail',
      desc: 'Production workflow events · connected.',
      demo: false,
      banners: `${connectedCatalogueBanner(s)}${connectedReadOnlyGovernanceBanner(s)}`,
      panelsHtml: `<section class="ri-ds-panel" style="grid-column:1/-1">
        <h3 class="ri-ds-panel__title">Workflow events</h3>
        ${renderConnectedAuditLoadPanel()}
        <p class="ri-muted">Demo audit narrative is hidden. Events load from <code>GET /api/ri-lab/workflow-events</code>.</p>
      </section>`,
    });
  }
  const rows = filterAuditEvents(getState().auditEvents).map(
    (e) => `<tr>
      <td>${new Date(e.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</td>
      <td>${esc(e.user)}</td>
      <td>${esc(e.action)}</td>
      <td>${esc(e.recordType)} ${esc(e.recordId)}</td>
      <td>${e.previousValue ? esc(e.previousValue) : '—'} → ${e.newValue ? esc(e.newValue) : '—'}</td>
    </tr>`,
  );
  return tplEnterpriseRegisterPage({
    title: 'Audit Trail',
    desc: 'Governed workflow history for regulatory decisions and assignments.',
    demo: true,
    summaryItems: [
      ['Events', String(rows.length)],
      ['Mode', 'Presentation'],
      ['Scope', 'Scenario'],
      ['Writes', 'Demo'],
    ],
    toolbar: tplSearch({ id: 'audit-search', placeholder: 'Search audit…', ariaLabel: 'Search audit', compact: true }),
    thead: `<tr><th>Time</th><th>User</th><th>Action</th><th>Record</th><th>Change</th></tr>`,
    tbody: rows.join(''),
    emptyTitle: 'No audit events yet',
    detailHtml: `<h3 class="ri-ds-panel__title">Audit detail</h3><p class="ri-muted">Select a workflow event to inspect previous and new values. Presentation mode uses demonstration audit rows only.</p>`,
    paginationMeta: `Showing 1–${rows.length} of ${rows.length} events`,
  });
}

function viewAdmin() {
  const s = getState();
  if (isConnectedBackendActive(s)) {
    const session = s.platformConfig?.backendSession;
    const perms = session?.permissions || [];
    return tplAdministrationPage({
      title: 'Administration',
      desc: 'Authenticated FORGENIQ tenant · connected read-only.',
      demo: false,
      banners: `${connectedCatalogueBanner(s)}${connectedReadOnlyOperationsBanner()}`,
      panelsHtml: `
        <section class="ri-ds-panel"><h3 class="ri-ds-panel__title">Session</h3>
          <dl class="ri-dl">
            <dt>User</dt><dd class="ri-mono">${esc(session?.userId || s.connectivity?.clerkUserId || '—')}</dd>
            <dt>Organisation</dt><dd>${esc(session?.organisationName || '—')} <span class="ri-mono">${esc(session?.organisationId || s.connectivity?.activeOrganisationId || '')}</span></dd>
            <dt>Role</dt><dd>${esc(session?.role || '—')}</dd>
            <dt>Writes</dt><dd>Disabled (read-only integration)</dd>
          </dl>
        </section>
        <section class="ri-ds-panel"><h3 class="ri-ds-panel__title">Permissions (read)</h3>
          <p class="ri-muted">${perms.length ? esc(perms.join(', ')) : '—'}</p>
        </section>
        <section class="ri-ds-panel"><h3 class="ri-ds-panel__title">Operations</h3>
          <ul class="ri-list">
            <li><a class="ri-ds-link" href="#/admin/sources">Regulatory sources &amp; connectors</a></li>
            <li><a class="ri-ds-link" href="#/ingestion">Ingestion Monitor</a></li>
            <li><a class="ri-ds-link" href="#/notifications">Attention Centre</a></li>
            <li><a class="ri-ds-link" href="#/admin/classification-policy">Regulatory classification policy</a></li>
            <li><a class="ri-ds-link" href="#/admin/health">Platform health</a></li>
            <li><a class="ri-ds-link" href="#/admin/readiness">Readiness dashboard</a></li>
            <li><a class="ri-ds-link" href="#/audit">Audit trail (workflow events)</a></li>
          </ul>
          <p class="ri-muted">User invitations, role changes, organisation profile edits and demo reset are unavailable in connected read-only mode.</p>
        </section>`,
    });
  }
  const org = s.org;
  const demo = getDemoUser();
  return tplAdministrationPage({
    title: 'Administration',
    desc: 'Design Lab settings for demonstrations with premium selection controls and management panels.',
    demo: true,
    toolbar: `${tplSelectNative({
      id: 'demo-user-select',
      label: 'Demo persona',
      options: (s.people || []).map((p) => ({ value: p.id, label: `${p.name} — ${p.title}` })),
      value: s.currentDemoUserId || '',
    })}
      ${tplBtn('Apply', { variant: 'primary', attrs: 'id="save-demo-user"' })}`,
    panelsHtml: `
      <section class="ri-ds-panel"><h3 class="ri-ds-panel__title">Demo persona</h3>
        <p class="ri-muted">Controls <strong>My Work</strong>, <strong>My Team</strong>, and dashboard work summary. Not a live authentication model.</p>
        <p><strong>${esc(demo?.name)}</strong> — ${esc(demo?.title)}</p>
      </section>
      <section class="ri-ds-panel"><h3 class="ri-ds-panel__title">Organisation profile</h3>
        <p>${esc(org.name)} — ${esc((org.entities || []).join(', '))}</p>
        <p><a class="ri-ds-link" href="#/admin/organisation">View full organisation profile (AI reasoning)</a></p>
      </section>
      <section class="ri-ds-panel" style="grid-column:1/-1"><h3 class="ri-ds-panel__title">People &amp; teams (mock)</h3>
        <ul>${(s.people || []).map((u) => `<li>${esc(u.name)} — ${esc(u.title)}</li>`).join('')}</ul>
        <p class="ri-muted" style="margin-top:12px"><a class="ri-ds-link" href="#/demo">Demo Journeys</a> · <a class="ri-ds-link" href="#/admin/platform">Platform architecture</a> · <a class="ri-ds-link" href="#/admin/health">Platform health</a> · <a class="ri-ds-link" href="#/admin/readiness">Readiness</a> · <a class="ri-ds-link" href="#/admin/sources">Sources</a> · <a class="ri-ds-link" href="#/ingestion">Ingestion</a></p>
        <button type="button" class="ri-ds-btn ri-ds-btn--danger" id="admin-reset" style="margin-top:12px">Reset demo environment</button>
      </section>`,
  });
}

function notFound(type, id) {
  return notFoundState(type, id);
}
