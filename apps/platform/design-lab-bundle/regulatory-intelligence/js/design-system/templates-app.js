/**
 * Phase B — local interactive page template previews.
 * Demonstration content only. Not linked from operational RI navigation.
 * Does not modify operational pages, dashboard, or Market Intelligence.
 */

import { dsIcons } from './icons.js';
import { mountSelect } from './components/select.js';
import { mountDatePicker } from './components/date-picker.js';

const TEMPLATES = [
  { id: 'publications', label: 'Publications', template: 'Intelligence Library' },
  { id: 'obligations', label: 'Obligations', template: 'Enterprise Register' },
  { id: 'ai-findings', label: 'AI Findings', template: 'Review Workspace' },
  { id: 'assessments', label: 'Impact Assessments', template: 'Workflow Workspace' },
  { id: 'calendar', label: 'Regulatory Calendar', template: 'Calendar Workspace' },
  { id: 'ask-ri', label: 'Ask RI', template: 'AI Workspace' },
  { id: 'organisation', label: 'Organisation Settings', template: 'Administration' },
];

const DEMO = {
  publications: [
    {
      id: 'PUB-104',
      regulator: 'FCA',
      type: 'Finalised Guidance',
      title: 'FG26/4 — Fair value assessment expectations for consumer finance',
      summary: 'Demonstration publication summary for design review. Not operational data.',
      status: 'open',
      published: '2026-11-12',
    },
    {
      id: 'PUB-105',
      regulator: 'PRA',
      type: 'Dear CEO',
      title: 'Operational resilience — self-assessment attestation reminder',
      summary: 'Demonstration publication for local template preview only.',
      status: 'progress',
      published: '2026-11-03',
    },
    {
      id: 'PUB-106',
      regulator: 'FCA',
      type: 'Consultation Paper',
      title: 'CP26/38 — Financial crime controls in consumer credit',
      summary: 'Demonstration consultation entry used to exercise library filters and detail drawer.',
      status: 'pending',
      published: '2026-10-21',
    },
  ],
  obligations: [
    { id: 'OB-8841', title: 'Client money reconciliation timing', owner: 'Treasury Ops', status: 'open', priority: 'high', due: '2026-12-18' },
    { id: 'OB-8842', title: 'Outsourcing notification threshold review', owner: 'Vendor Risk', status: 'progress', priority: 'med', due: '2027-01-09' },
    { id: 'OB-8843', title: 'Board MI attestation cadence', owner: 'Governance', status: 'pending', priority: 'med', due: '2026-12-30' },
    { id: 'OB-8844', title: 'Consumer Duty outcome testing evidence', owner: 'Conduct', status: 'verified', priority: 'low', due: '2027-02-14' },
  ],
  findings: [
    { id: 'F-1042', title: 'Client money reconciliation timing', status: 'pending', filter: 'AWAITING', regulator: 'FCA' },
    { id: 'F-1043', title: 'Operational resilience self-assessment', status: 'verified', filter: 'VERIFIED_UAT', regulator: 'PRA' },
    { id: 'F-1044', title: 'Outsourcing notification threshold', status: 'open', filter: 'NEEDS', regulator: 'FCA' },
    { id: 'F-1045', title: 'Board MI attestation cadence', status: 'rejected', filter: 'REJECTED', regulator: 'PRA' },
  ],
  assessments: [
    { id: 'IA-119', title: 'CP26/38 applicability assessment', stage: 'Maker review', owner: 'Conduct Lead', due: '2026-12-12', status: 'pending' },
    { id: 'IA-120', title: 'Dear CEO resilience attestation impact', stage: 'Impact scoping', owner: 'Ops Risk', due: '2026-12-20', status: 'progress' },
    { id: 'IA-121', title: 'FG26/4 product governance mapping', stage: 'Approved', owner: 'Compliance', due: '2026-11-28', status: 'approved' },
  ],
  events: [
    { day: 3, label: 'OB-8841 due', kind: 'obligation' },
    { day: 12, label: 'IA-119 review', kind: 'assessment' },
    { day: 18, label: 'FG26/4 effective', kind: 'publication' },
  ],
};

function badge(kind, label) {
  return `<span class="ri-ds-badge ri-ds-badge--${kind}"><span class="ri-ds-badge__dot" aria-hidden="true"></span>${label}</span>`;
}

function pageHead({ kicker, title, desc }) {
  return `<header class="ri-ds-page-head">
    <p class="ri-ds-page-kicker">${kicker}</p>
    <h2 class="ri-ds-page-title">${title}</h2>
    <p class="ri-ds-page-desc">${desc}</p>
    <span class="ri-ds-page-demo">Demonstration data · not operational</span>
  </header>`;
}

function currentRoute() {
  const hash = (location.hash || '#/publications').replace(/^#\/?/, '');
  const id = hash.split('?')[0].split('/')[0] || 'publications';
  return TEMPLATES.some((t) => t.id === id) ? id : 'publications';
}

function summaryCards(items) {
  return `<div class="ri-ds-summary">${items
    .map(
      ([label, value]) => `<div class="ri-ds-summary__card"><div class="ri-ds-summary__label">${label}</div><div class="ri-ds-summary__value">${value}</div></div>`,
    )
    .join('')}</div>`;
}

function createOverlayApi(host) {
  host.insertAdjacentHTML(
    'beforeend',
    `<div class="ri-ds-overlay" data-tpl-overlay hidden>
      <div class="ri-ds-modal" role="dialog" aria-modal="true" aria-labelledby="ri-ds-tpl-modal-title">
        <div class="ri-ds-modal__head">
          <h3 class="ri-ds-modal__title" id="ri-ds-tpl-modal-title">Detail</h3>
          <button type="button" class="ri-ds-modal__close" data-tpl-close-modal aria-label="Close">${dsIcons.x}</button>
        </div>
        <div class="ri-ds-modal__body" data-tpl-modal-body></div>
        <div class="ri-ds-modal__actions" data-tpl-modal-actions></div>
      </div>
    </div>
    <div class="ri-ds-drawer-root" data-tpl-drawer hidden>
      <button type="button" class="ri-ds-drawer-root__scrim" data-tpl-close-drawer aria-label="Close drawer"></button>
      <aside class="ri-ds-drawer" role="dialog" aria-modal="true" aria-label="Record detail">
        <div class="ri-ds-modal__head">
          <h3 class="ri-ds-modal__title" data-tpl-drawer-title>Detail</h3>
          <button type="button" class="ri-ds-modal__close" data-tpl-close-drawer aria-label="Close">${dsIcons.x}</button>
        </div>
        <div data-tpl-drawer-body></div>
      </aside>
    </div>`,
  );

  const overlay = host.querySelector('[data-tpl-overlay]');
  const drawer = host.querySelector('[data-tpl-drawer]');

  function openModal({ title, body, actions }) {
    host.querySelector('#ri-ds-tpl-modal-title').textContent = title;
    host.querySelector('[data-tpl-modal-body]').innerHTML = body;
    host.querySelector('[data-tpl-modal-actions]').innerHTML =
      actions ||
      `<button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-tpl-close-modal>Close</button>`;
    overlay.hidden = false;
    overlay.classList.add('is-open');
  }

  function closeModal() {
    overlay.classList.remove('is-open');
    overlay.hidden = true;
  }

  function openDrawer({ title, body }) {
    host.querySelector('[data-tpl-drawer-title]').textContent = title;
    host.querySelector('[data-tpl-drawer-body]').innerHTML = body;
    drawer.hidden = false;
    drawer.classList.add('is-open');
  }

  function closeDrawer() {
    drawer.classList.remove('is-open');
    drawer.hidden = true;
  }

  host.addEventListener('click', (event) => {
    if (event.target.closest('[data-tpl-close-modal]') || event.target === overlay) closeModal();
    if (event.target.closest('[data-tpl-close-drawer]')) closeDrawer();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (overlay.classList.contains('is-open')) closeModal();
    if (drawer.classList.contains('is-open')) closeDrawer();
  });

  return { openModal, closeModal, openDrawer, closeDrawer };
}

function mountPublications(root, ui) {
  let filter = 'ALL';
  const filters = [
    { id: 'ALL', label: 'All', count: 3 },
    { id: 'FCA', label: 'FCA', count: 2 },
    { id: 'PRA', label: 'PRA', count: 1 },
    { id: 'GUIDANCE', label: 'Guidance', count: 1 },
  ];

  function render() {
    const rows = DEMO.publications.filter((p) => {
      if (filter === 'FCA' || filter === 'PRA') return p.regulator === filter;
      if (filter === 'GUIDANCE') return p.type.includes('Guidance');
      return true;
    });

    root.innerHTML = `
      ${pageHead({
        kicker: 'Template 2 · Intelligence Library',
        title: 'Publications',
        desc: 'Regulatory publication library with premium search, regulator filters, metadata, detail drawer and pagination. Preserves library purpose from operational #/library.',
      })}
      <div class="ri-ds-toolbar">
        <div class="ri-ds-search" data-pub-search>
          <span class="ri-ds-search__icon">${dsIcons.search}</span>
          <input class="ri-ds-search__input" type="search" placeholder="Search publications…" aria-label="Search publications" />
        </div>
        <div data-pub-type></div>
        <button type="button" class="ri-ds-btn ri-ds-btn--secondary">${dsIcons.filter} Advanced</button>
      </div>
      <div class="ri-ds-filter-bar" role="group" aria-label="Publication filters">
        ${filters
          .map(
            (f) =>
              `<button type="button" class="ri-ds-filter-chip ${filter === f.id ? 'is-selected' : ''}" data-pub-filter="${f.id}" aria-pressed="${filter === f.id}">${f.label} (${f.count})</button>`,
          )
          .join('')}
      </div>
      <div class="ri-ds-pub-grid" style="margin-top:14px">
        ${rows
          .map(
            (p) => `<article class="ri-ds-pub-card">
              <div class="ri-ds-pub-card__reg">${p.regulator} · ${p.type}</div>
              <a class="ri-ds-link ri-ds-link--title" href="#/publications" data-open-pub="${p.id}">${p.title}</a>
              <p class="ri-ds-pub-card__summary">${p.summary}</p>
              <div class="ri-ds-pub-card__meta">
                ${badge(p.status, p.status)}
                <span class="ri-ds-link-meta" style="margin:0">Published ${p.published}</span>
                <a class="ri-ds-link ri-ds-link--external" href="https://www.fca.org.uk/" target="_blank" rel="noopener noreferrer">Source ${dsIcons.externalLink}<span class="ri-ds-sr-only">(opens in a new tab)</span></a>
                <button type="button" class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" data-open-pub="${p.id}">Open</button>
              </div>
            </article>`,
          )
          .join('')}
      </div>
      <div class="ri-ds-pagination" style="margin-top:14px">
        <div class="ri-ds-pagination__meta">Showing 1–${rows.length} of ${rows.length} demonstration publications</div>
        <div class="ri-ds-pagination__controls">
          <button type="button" class="ri-ds-page-btn" disabled>${dsIcons.chevronLeft}</button>
          <button type="button" class="ri-ds-page-btn is-current" aria-current="page">1</button>
          <button type="button" class="ri-ds-page-btn" disabled>${dsIcons.chevronRight}</button>
        </div>
      </div>
    `;

    mountSelect(root.querySelector('[data-pub-type]'), {
      id: 'pub-type',
      label: 'Publication type',
      options: [
        { value: 'all', label: 'All types' },
        { value: 'guidance', label: 'Finalised Guidance' },
        { value: 'cp', label: 'Consultation Paper' },
        { value: 'ceo', label: 'Dear CEO' },
      ],
      value: 'all',
    });
  }

  render();
  root.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-pub-filter]');
    if (chip) {
      filter = chip.getAttribute('data-pub-filter');
      render();
      return;
    }
    const open = event.target.closest('[data-open-pub]');
    if (open) {
      const pub = DEMO.publications.find((p) => p.id === open.getAttribute('data-open-pub'));
      if (!pub) return;
      ui.openDrawer({
        title: pub.id,
        body: `<a class="ri-ds-link ri-ds-link--title" href="#/publications">${pub.title}</a>
          <p class="ri-ds-link-meta">${pub.regulator} · ${pub.type} · ${pub.published}</p>
          <p class="ri-ds-prose" style="margin-top:12px">${pub.summary}</p>
          <div class="ri-ds-badge-row" style="margin:12px 0">${badge(pub.status, pub.status)}</div>
          <p class="ri-ds-prose">Operational detail tabs (Overview, Source, Changes, AI Analysis, Applicability, Related, Audit) remain unchanged when this template is later applied.</p>
          <div class="ri-ds-btn-row" style="margin-top:14px">
            <button type="button" class="ri-ds-btn ri-ds-btn--primary">Open full record</button>
            <button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-tpl-close-drawer>Close</button>
          </div>`,
      });
    }
  });
}

function mountObligations(root, ui) {
  let sortKey = 'id';
  let selected = 'OB-8841';

  function rows() {
    return [...DEMO.obligations].sort((a, b) => String(a[sortKey]).localeCompare(String(b[sortKey])));
  }

  function render() {
    const data = rows();
    const active = data.find((r) => r.id === selected) || data[0];
    root.innerHTML = `
      ${pageHead({
        kicker: 'Template 3 · Enterprise Register',
        title: 'Obligations',
        desc: 'Sortable register with summary indicators, premium search, advanced filters, status badges, row actions and record detail. Also the pattern for regulatory changes, risks and controls.',
      })}
      ${summaryCards([
        ['Open', '2'],
        ['In progress', '1'],
        ['Pending review', '1'],
        ['Verified', '1'],
      ])}
      <div class="ri-ds-toolbar">
        <div class="ri-ds-search">
          <span class="ri-ds-search__icon">${dsIcons.search}</span>
          <input class="ri-ds-search__input" type="search" placeholder="Search obligations…" aria-label="Search obligations" />
        </div>
        <div data-ob-status></div>
        <div data-ob-priority></div>
        <button type="button" class="ri-ds-btn ri-ds-btn--secondary">Advanced filters</button>
      </div>
      <div class="ri-ds-workspace">
        <div class="ri-ds-table-shell">
          <div class="ri-ds-table-wrap">
            <table class="ri-ds-table">
              <thead>
                <tr>
                  <th><button type="button" data-ob-sort="id">ID</button></th>
                  <th><button type="button" data-ob-sort="title">Title</button></th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Due</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${data
                  .map(
                    (r) => `<tr class="${r.id === selected ? 'is-selected' : ''}">
                      <td><a class="ri-ds-link ri-ds-link-cite" href="#/obligations" data-ob-select="${r.id}">${r.id}</a></td>
                      <td><a class="ri-ds-link ri-ds-link--compact" href="#/obligations" data-ob-select="${r.id}">${r.title}</a></td>
                      <td>${r.owner}</td>
                      <td>${badge(r.status, r.status)}</td>
                      <td>${badge(r.priority, r.priority)}</td>
                      <td>${r.due}</td>
                      <td><button type="button" class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" data-ob-select="${r.id}">Open</button></td>
                    </tr>`,
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
          <div class="ri-ds-pagination">
            <div class="ri-ds-pagination__meta">Showing 1–${data.length} of ${data.length} demonstration obligations</div>
            <div class="ri-ds-pagination__controls">
              <button type="button" class="ri-ds-page-btn is-current" aria-current="page">1</button>
            </div>
          </div>
        </div>
        <aside class="ri-ds-panel">
          <h3 class="ri-ds-panel__title">Record detail</h3>
          <a class="ri-ds-link ri-ds-link--title" href="#/obligations">${active.title}</a>
          <p class="ri-ds-link-meta">${active.id} · Owner ${active.owner}</p>
          <div class="ri-ds-badge-row" style="margin:12px 0">${badge(active.status, active.status)}${badge(active.priority, active.priority)}</div>
          <p class="ri-ds-prose">Due ${active.due}. Demonstration detail panel — operational obligation panels, lineage and maker-checker controls are preserved for later migration.</p>
          <div class="ri-ds-btn-row" style="margin-top:14px">
            <button type="button" class="ri-ds-btn ri-ds-btn--primary" data-ob-modal>Review actions</button>
            <button type="button" class="ri-ds-btn ri-ds-btn--secondary">Linked evidence</button>
          </div>
        </aside>
      </div>
    `;
    mountSelect(root.querySelector('[data-ob-status]'), {
      id: 'ob-status',
      label: 'Status',
      options: [
        { value: 'all', label: 'All statuses' },
        { value: 'open', label: 'Open' },
        { value: 'progress', label: 'In progress' },
        { value: 'pending', label: 'Pending review' },
      ],
      value: 'all',
    });
    mountSelect(root.querySelector('[data-ob-priority]'), {
      id: 'ob-priority',
      label: 'Priority',
      options: [
        { value: 'all', label: 'All priorities' },
        { value: 'high', label: 'High' },
        { value: 'med', label: 'Medium' },
        { value: 'low', label: 'Low' },
      ],
      value: 'all',
    });
  }

  render();
  root.addEventListener('click', (event) => {
    const sort = event.target.closest('[data-ob-sort]');
    if (sort) {
      sortKey = sort.getAttribute('data-ob-sort');
      render();
      return;
    }
    const sel = event.target.closest('[data-ob-select]');
    if (sel) {
      selected = sel.getAttribute('data-ob-select');
      render();
      return;
    }
    if (event.target.closest('[data-ob-modal]')) {
      ui.openModal({
        title: 'Obligation actions',
        body: '<p>Demonstration confirmation for assignment and review. Existing obligation permissions and workflows are unchanged.</p>',
        actions: `<button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-tpl-close-modal>Cancel</button>
          <button type="button" class="ri-ds-btn ri-ds-btn--primary" data-tpl-close-modal>Confirm</button>`,
      });
    }
  });
}

function mountAiFindings(root, ui) {
  let selectedFilter = 'ALL';
  const filters = [
    { id: 'ALL', label: 'All', count: 4 },
    { id: 'AWAITING', label: 'Awaiting first review', count: 1 },
    { id: 'VERIFIED', label: 'Verified (regulatory)', count: 0 },
    { id: 'VERIFIED_UAT', label: 'Verified (UAT)', count: 1 },
    { id: 'NEEDS', label: 'Needs Review', count: 1 },
    { id: 'REJECTED', label: 'Rejected', count: 1 },
  ];

  function render() {
    const rows = DEMO.findings.filter((f) => selectedFilter === 'ALL' || f.filter === selectedFilter);
    root.innerHTML = `
      ${pageHead({
        kicker: 'Template 4 · Review Workspace',
        title: 'AI Findings',
        desc: 'Findings register with approved persistent filter highlighting, evidence, classification and maker-checker actions. Regulatory vs UAT verification remain separate.',
      })}
      ${summaryCards([
        ['Awaiting first review', '1'],
        ['Regulatory verified', '0'],
        ['UAT verified', '1'],
        ['Needs review', '1'],
      ])}
      <div class="ri-ds-filter-bar" role="group" aria-label="Triage verification filters">
        ${filters
          .map(
            (f) =>
              `<button type="button" class="ri-ds-filter-chip ${selectedFilter === f.id ? 'is-selected' : ''}" data-af-filter="${f.id}" aria-pressed="${selectedFilter === f.id}">${f.label} (${f.count})</button>`,
          )
          .join('')}
      </div>
      <div class="ri-ds-workspace" style="margin-top:14px">
        <div class="ri-ds-table-shell">
          <div class="ri-ds-table-toolbar">
            <div class="ri-ds-search ri-ds-search--compact">
              <span class="ri-ds-search__icon">${dsIcons.search}</span>
              <input class="ri-ds-search__input" type="search" placeholder="Search findings…" aria-label="Search findings" />
            </div>
            <button type="button" class="ri-ds-btn ri-ds-btn--secondary">Export summary</button>
          </div>
          <div class="ri-ds-table-wrap">
            <table class="ri-ds-table">
              <thead><tr><th>ID</th><th>Title</th><th>Regulator</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${rows
                  .map(
                    (f) => `<tr>
                      <td><a class="ri-ds-link ri-ds-link-cite" href="#/ai-findings" data-af-open="${f.id}">${f.id}</a></td>
                      <td><a class="ri-ds-link ri-ds-link--compact" href="#/ai-findings" data-af-open="${f.id}">${f.title}</a></td>
                      <td>${f.regulator}</td>
                      <td>${badge(f.status, f.status)}</td>
                      <td><button type="button" class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" data-af-open="${f.id}">Review</button></td>
                    </tr>`,
                  )
                  .join('') || `<tr><td colspan="5"><div class="ri-ds-empty"><div class="ri-ds-empty__title">No matching results</div><p class="ri-ds-empty__hint">Try another verification filter.</p></div></td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
        <aside class="ri-ds-panel">
          <h3 class="ri-ds-panel__title">Review panel</h3>
          <p class="ri-ds-prose">Select a finding to inspect source evidence, AI recommendation and verification actions. AI recommendations remain provisional.</p>
          <div class="ri-ds-stage" style="margin-top:12px">
            <span class="ri-ds-stage__step is-done">Extracted</span>
            <span class="ri-ds-stage__step is-active">Human review</span>
            <span class="ri-ds-stage__step">Verification</span>
            <span class="ri-ds-stage__step">Approval</span>
          </div>
          <div class="ri-ds-btn-row">
            <button type="button" class="ri-ds-btn ri-ds-btn--primary" data-af-verify>Verify (regulatory)</button>
            <button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-af-uat>Verify (UAT)</button>
            <button type="button" class="ri-ds-btn ri-ds-btn--danger" data-af-reject>Reject</button>
          </div>
        </aside>
      </div>
    `;
  }

  render();
  root.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-af-filter]');
    if (chip) {
      selectedFilter = chip.getAttribute('data-af-filter');
      render();
      return;
    }
    const open = event.target.closest('[data-af-open]');
    if (open) {
      const finding = DEMO.findings.find((f) => f.id === open.getAttribute('data-af-open'));
      ui.openDrawer({
        title: finding.id,
        body: `<a class="ri-ds-link ri-ds-link--title" href="#/ai-findings">${finding.title}</a>
          <p class="ri-ds-link-meta">${finding.regulator} · Demonstration finding</p>
          <p class="ri-ds-prose" style="margin-top:12px">Citation / lineage presentation and maker-checker controls are represented here for design review. Classification semantics are unchanged.</p>
          <div class="ri-ds-badge-row" style="margin:12px 0">${badge(finding.status, finding.status)}</div>
          <p class="ri-ds-prose"><strong style="color:var(--ri-ds-text)">Source evidence</strong><br>Demonstration excerpt placeholder — no fabricated regulatory text.</p>`,
      });
      return;
    }
    if (event.target.closest('[data-af-verify], [data-af-uat], [data-af-reject]')) {
      const destructive = event.target.closest('[data-af-reject]');
      ui.openModal({
        title: destructive ? 'Reject finding' : 'Confirm verification',
        body: destructive
          ? '<p>Destructive confirmation styling. Operational rejection rules remain unchanged.</p>'
          : '<p>Human verification confirmation. Regulatory and UAT verification stay strictly separate.</p>',
        actions: `<button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-tpl-close-modal>Cancel</button>
          <button type="button" class="ri-ds-btn ${destructive ? 'ri-ds-btn--danger' : 'ri-ds-btn--primary'}" data-tpl-close-modal>${destructive ? 'Reject' : 'Confirm'}</button>`,
      });
    }
  });
}

function mountAssessments(root, ui) {
  let selected = 'IA-119';
  function render() {
    const active = DEMO.assessments.find((a) => a.id === selected) || DEMO.assessments[0];
    root.innerHTML = `
      ${pageHead({
        kicker: 'Template 5 · Workflow Workspace',
        title: 'Impact Assessments',
        desc: 'Workflow overview with owners, deadlines, structured forms, linked records, evidence and review controls. Existing stages and permissions are preserved for later migration.',
      })}
      ${summaryCards([
        ['Active', '2'],
        ['Maker review', '1'],
        ['Approved', '1'],
        ['Overdue', '0'],
      ])}
      <div class="ri-ds-workspace">
        <div class="ri-ds-table-shell">
          <div class="ri-ds-table-toolbar">
            <div class="ri-ds-search ri-ds-search--compact">
              <span class="ri-ds-search__icon">${dsIcons.search}</span>
              <input class="ri-ds-search__input" type="search" placeholder="Search assessments…" aria-label="Search assessments" />
            </div>
            <div data-ia-owner></div>
          </div>
          <div class="ri-ds-table-wrap">
            <table class="ri-ds-table">
              <thead><tr><th>ID</th><th>Title</th><th>Stage</th><th>Owner</th><th>Due</th><th></th></tr></thead>
              <tbody>
                ${DEMO.assessments
                  .map(
                    (a) => `<tr class="${a.id === selected ? 'is-selected' : ''}">
                      <td><a class="ri-ds-link ri-ds-link-cite" href="#/assessments" data-ia="${a.id}">${a.id}</a></td>
                      <td><a class="ri-ds-link ri-ds-link--compact" href="#/assessments" data-ia="${a.id}">${a.title}</a></td>
                      <td>${a.stage}</td>
                      <td>${a.owner}</td>
                      <td>${a.due}</td>
                      <td><button type="button" class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" data-ia="${a.id}">Open</button></td>
                    </tr>`,
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
        <aside class="ri-ds-panel">
          <h3 class="ri-ds-panel__title">Assessment workspace</h3>
          <a class="ri-ds-link ri-ds-link--title" href="#/assessments">${active.title}</a>
          <p class="ri-ds-link-meta">${active.id} · ${active.owner} · Due ${active.due}</p>
          <div class="ri-ds-stage" style="margin-top:12px">
            <span class="ri-ds-stage__step is-done">Intake</span>
            <span class="ri-ds-stage__step ${active.stage === 'Impact scoping' ? 'is-active' : 'is-done'}">Scoping</span>
            <span class="ri-ds-stage__step ${active.stage === 'Maker review' ? 'is-active' : active.status === 'approved' ? 'is-done' : ''}">Maker review</span>
            <span class="ri-ds-stage__step ${active.status === 'approved' ? 'is-done' : ''}">Approved</span>
          </div>
          <div class="ri-ds-field" style="margin-top:10px">
            <label class="ri-ds-field__label" for="ia-rationale">Assessment rationale</label>
            <textarea id="ia-rationale" class="ri-ds-textarea" placeholder="Structured form field — demonstration only"></textarea>
          </div>
          <p class="ri-ds-prose" style="margin-top:10px">Linked publication:
            <a class="ri-ds-link ri-ds-link--inline" href="#/publications">CP26/38</a>
          </p>
          <div class="ri-ds-btn-row" style="margin-top:14px">
            <button type="button" class="ri-ds-btn ri-ds-btn--primary" data-ia-submit>Submit for checker</button>
            <button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-ia-evidence>Evidence</button>
          </div>
        </aside>
      </div>
    `;
    mountSelect(root.querySelector('[data-ia-owner]'), {
      id: 'ia-owner',
      label: 'Owner',
      options: [
        { value: 'all', label: 'All owners' },
        { value: 'conduct', label: 'Conduct Lead' },
        { value: 'ops', label: 'Ops Risk' },
      ],
      value: 'all',
    });
  }

  render();
  root.addEventListener('click', (event) => {
    const sel = event.target.closest('[data-ia]');
    if (sel) {
      selected = sel.getAttribute('data-ia');
      render();
      return;
    }
    if (event.target.closest('[data-ia-submit]')) {
      ui.openModal({
        title: 'Submit for checker review',
        body: '<p>Maker-checker confirmation. Existing workflow permissions are unchanged.</p>',
        actions: `<button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-tpl-close-modal>Cancel</button>
          <button type="button" class="ri-ds-btn ri-ds-btn--primary" data-tpl-close-modal>Submit</button>`,
      });
    }
    if (event.target.closest('[data-ia-evidence]')) {
      ui.openDrawer({
        title: 'Linked evidence',
        body: `<p class="ri-ds-prose">Demonstration evidence list for design review.</p>
          <div class="ri-ds-link-row"><a class="ri-ds-link ri-ds-link--title" href="#/assessments">Board MI pack excerpt</a><span class="ri-ds-link-meta">Document</span></div>
          <div class="ri-ds-link-row"><a class="ri-ds-link ri-ds-link-cite" href="#/assessments">SYSC 8.1.5R</a><span class="ri-ds-link-meta">Citation</span></div>`,
      });
    }
  });
}

function mountCalendar(root, ui) {
  let view = 'month';
  function render() {
    const days = Array.from({ length: 28 }, (_, i) => i + 1);
    root.innerHTML = `
      ${pageHead({
        kicker: 'Template 6 · Calendar Workspace',
        title: 'Regulatory Calendar',
        desc: 'Month and list views, premium date controls, regulator filters and deadline indicators. Uses existing calendar capabilities — no invented operational events beyond labelled demonstration items.',
      })}
      <div class="ri-ds-toolbar">
        <div class="ri-ds-segment" role="group" aria-label="Calendar view">
          <button type="button" class="ri-ds-segment__btn ${view === 'month' ? 'is-selected' : ''}" data-cal-view="month" aria-pressed="${view === 'month'}">Month</button>
          <button type="button" class="ri-ds-segment__btn ${view === 'list' ? 'is-selected' : ''}" data-cal-view="list" aria-pressed="${view === 'list'}">List</button>
        </div>
        <div data-cal-reg></div>
        <div data-cal-date></div>
        <button type="button" class="ri-ds-btn ri-ds-btn--secondary">${dsIcons.chevronLeft}</button>
        <button type="button" class="ri-ds-btn ri-ds-btn--secondary">${dsIcons.chevronRight}</button>
      </div>
      <div class="ri-ds-panel">
        <h3 class="ri-ds-panel__title">December 2026 · demonstration window</h3>
        ${
          view === 'month'
            ? `<div class="ri-ds-cal-grid" aria-label="Month calendar">
                ${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => `<div class="ri-ds-calendar__dow">${d}</div>`).join('')}
                ${days
                  .map((day) => {
                    const events = DEMO.events.filter((e) => e.day === day);
                    return `<div class="ri-ds-cal-cell"><div class="ri-ds-cal-cell__day">${day}</div>${events
                      .map((e) => `<button type="button" class="ri-ds-cal-event" data-cal-event="${e.label}">${e.label}</button>`)
                      .join('')}</div>`;
                  })
                  .join('')}
              </div>`
            : `<div class="ri-ds-link-list">
                ${DEMO.events
                  .map(
                    (e) => `<div class="ri-ds-link-row">
                      <button type="button" class="ri-ds-link ri-ds-link--compact" style="background:none;border:0;padding:0;cursor:pointer;text-align:left" data-cal-event="${e.label}">${e.label}</button>
                      <span class="ri-ds-link-meta">1 Dec ${e.day} · ${e.kind}</span>
                    </div>`,
                  )
                  .join('')}
              </div>`
        }
      </div>
    `;
    mountSelect(root.querySelector('[data-cal-reg]'), {
      id: 'cal-reg',
      label: 'Regulator',
      options: [
        { value: 'all', label: 'All regulators' },
        { value: 'fca', label: 'FCA' },
        { value: 'pra', label: 'PRA' },
      ],
      value: 'all',
    });
    mountDatePicker(root.querySelector('[data-cal-date]'), {
      id: 'cal-jump',
      mode: 'single',
      value: '2026-12-01',
    });
  }

  render();
  root.addEventListener('click', (event) => {
    const v = event.target.closest('[data-cal-view]');
    if (v) {
      view = v.getAttribute('data-cal-view');
      render();
      return;
    }
    const ev = event.target.closest('[data-cal-event]');
    if (ev) {
      ui.openDrawer({
        title: 'Calendar event',
        body: `<a class="ri-ds-link ri-ds-link--title" href="#/calendar">${ev.getAttribute('data-cal-event')}</a>
          <p class="ri-ds-link-meta">Demonstration deadline indicator</p>
          <p class="ri-ds-prose" style="margin-top:12px">Operational calendar continues to load tenant events from the existing calendar API. Empty and error states remain accurate.</p>`,
      });
    }
  });
}

function mountAskRi(root) {
  const thread = [
    {
      role: 'user',
      text: 'How many open obligations are there?',
    },
    {
      role: 'assistant',
      text: 'Demonstration response for design review only. Ask RI would answer from authorised retrieval — no paid model call is made in this preview.',
      cite: 'Cited sources would appear here with premium link treatment.',
    },
  ];

  function render() {
    root.innerHTML = `
      ${pageHead({
        kicker: 'Template 7 · AI Workspace',
        title: 'Ask RI',
        desc: 'Premium conversation interface with question input, history, sourced responses and clear separation between available and unavailable information. No underlying AI configuration changes.',
      })}
      <div class="ri-ds-workspace">
        <section class="ri-ds-panel ri-ds-chat">
          <div class="ri-ds-chat__thread" data-ask-thread>
            ${thread
              .map(
                (m) => `<div class="ri-ds-chat__bubble ri-ds-chat__bubble--${m.role}">
                  <div class="ri-ds-chat__label">${m.role === 'user' ? 'You' : 'Ask RI'}</div>
                  <div>${m.text}</div>
                  ${m.cite ? `<div class="ri-ds-chat__cite"><a class="ri-ds-link ri-ds-link--inline" href="#/ask-ri">${m.cite}</a></div>` : ''}
                </div>`,
              )
              .join('')}
          </div>
          <div class="ri-ds-chat__compose">
            <textarea class="ri-ds-textarea" data-ask-input placeholder="Ask a regulatory question…" aria-label="Ask RI question"></textarea>
            <button type="button" class="ri-ds-btn ri-ds-btn--primary" data-ask-send>Ask</button>
          </div>
          <p class="ri-ds-link-meta">Suggested: ${['What regulatory changes currently affect Banking?', 'How many open obligations are there?']
            .map((q) => `<button type="button" class="ri-ds-link ri-ds-link--nav" style="background:none;border:0;padding:0;cursor:pointer;margin-right:10px" data-ask-suggest="${q}">${q}</button>`)
            .join('')}</p>
        </section>
        <aside class="ri-ds-panel">
          <h3 class="ri-ds-panel__title">Evidence & provenance</h3>
          <p class="ri-ds-prose">Sourced information is listed separately from unavailable information.</p>
          <div class="ri-ds-link-row" style="margin-top:12px">
            <a class="ri-ds-link ri-ds-link--compact" href="#/ask-ri">OB-8841 — Client money reconciliation timing</a>
            <span class="ri-ds-link-meta">Internal obligation reference</span>
          </div>
          <div class="ri-ds-link-row">
            <a class="ri-ds-link ri-ds-link--external" href="https://www.fca.org.uk/" target="_blank" rel="noopener noreferrer">FCA source${dsIcons.externalLink}<span class="ri-ds-sr-only">(opens in a new tab)</span></a>
            <span class="ri-ds-link-meta">External citation pattern</span>
          </div>
          <div class="ri-ds-empty" style="margin-top:14px">
            <div class="ri-ds-empty__title">Unavailable information</div>
            <p class="ri-ds-empty__hint">Ask RI does not invent answers when authorised evidence is missing.</p>
          </div>
        </aside>
      </div>
    `;
  }

  render();
  root.addEventListener('click', (event) => {
    const suggest = event.target.closest('[data-ask-suggest]');
    if (suggest) {
      root.querySelector('[data-ask-input]').value = suggest.getAttribute('data-ask-suggest');
      return;
    }
    if (event.target.closest('[data-ask-send]')) {
      const input = root.querySelector('[data-ask-input]');
      const text = input.value.trim();
      if (!text) return;
      thread.push({ role: 'user', text });
      thread.push({
        role: 'assistant',
        text: 'Demonstration reply only. No paid AI call was initiated for this design preview.',
        cite: 'Evidence references remain empty unless retrieval succeeds in the operational app.',
      });
      input.value = '';
      render();
    }
  });
}

function mountOrganisation(root, ui) {
  function render() {
    root.innerHTML = `
      ${pageHead({
        kicker: 'Template 8 · Administration Workspace',
        title: 'Organisation Settings',
        desc: 'Structured settings panels, organisation selector, management tables, role indicators, validation and confirmation dialogs. Existing administration permissions remain enforced in the operational app.',
      })}
      <div class="ri-ds-toolbar">
        <div data-org-select></div>
        <button type="button" class="ri-ds-btn ri-ds-btn--primary" data-org-save>Save changes</button>
        <button type="button" class="ri-ds-btn ri-ds-btn--danger" data-org-reset>Reset profile</button>
      </div>
      <div class="ri-ds-settings-grid">
        <section class="ri-ds-panel">
          <h3 class="ri-ds-panel__title">Organisation profile</h3>
          <div class="ri-ds-form-grid">
            <div class="ri-ds-field">
              <label class="ri-ds-field__label" for="org-name">Legal name<span class="ri-ds-field__req">*</span></label>
              <input id="org-name" class="ri-ds-input" value="Alpha Capital LLP" />
            </div>
            <div class="ri-ds-field">
              <label class="ri-ds-field__label" for="org-frn">FRN</label>
              <input id="org-frn" class="ri-ds-input is-success" value="123456" readonly />
              <div class="ri-ds-field__success">Read-only identifier</div>
            </div>
            <div class="ri-ds-field" style="grid-column:1 / -1">
              <label class="ri-ds-field__label" for="org-desc">Profile summary</label>
              <textarea id="org-desc" class="ri-ds-textarea">Demonstration organisation profile for design review.</textarea>
            </div>
          </div>
        </section>
        <section class="ri-ds-panel">
          <h3 class="ri-ds-panel__title">Roles & status</h3>
          <div class="ri-ds-badge-row" style="margin-bottom:12px">
            ${badge('approved', 'Active tenant')}
            ${badge('progress', 'RI entitled')}
            ${badge('pending', 'Checker required')}
          </div>
          <div class="ri-ds-table-shell">
            <div class="ri-ds-table-wrap">
              <table class="ri-ds-table ri-ds-table--compact">
                <thead><tr><th>Role</th><th>Members</th><th>Status</th></tr></thead>
                <tbody>
                  <tr><td>Compliance Lead</td><td>2</td><td>${badge('verified', 'Active')}</td></tr>
                  <tr><td>Maker</td><td>5</td><td>${badge('open', 'Open')}</td></tr>
                  <tr><td>Checker</td><td>3</td><td>${badge('pending', 'Pending')}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
        <section class="ri-ds-panel" style="grid-column:1 / -1">
          <h3 class="ri-ds-panel__title">Configuration controls</h3>
          <div class="ri-ds-form-grid">
            <label class="ri-ds-check"><input type="checkbox" checked /> Enable connected catalogue writes</label>
            <label class="ri-ds-check" style="gap:12px">Notify admins on profile change
              <span class="ri-ds-switch"><input type="checkbox" checked aria-label="Notify admins" /><span class="ri-ds-switch__track"></span></span>
            </label>
            <div class="ri-ds-field">
              <label class="ri-ds-field__label" for="org-err">Validation example</label>
              <input id="org-err" class="ri-ds-input is-invalid" value="" placeholder="Required jurisdiction code" aria-invalid="true" />
              <div class="ri-ds-field__error">Enter a valid jurisdiction code</div>
            </div>
          </div>
        </section>
      </div>
    `;
    mountSelect(root.querySelector('[data-org-select]'), {
      id: 'org-switcher',
      label: 'Organisation',
      options: [
        { value: 'alpha', label: 'Alpha Capital LLP' },
        { value: 'beta', label: 'Beta Markets Ltd' },
        { value: 'gamma', label: 'Gamma Custody Services' },
      ],
      value: 'alpha',
    });
  }

  render();
  root.addEventListener('click', (event) => {
    if (event.target.closest('[data-org-save]')) {
      ui.openModal({
        title: 'Save organisation settings',
        body: '<p>Confirmation dialog for configuration changes. Existing admin permissions still apply in the operational application.</p>',
        actions: `<button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-tpl-close-modal>Cancel</button>
          <button type="button" class="ri-ds-btn ri-ds-btn--primary" data-tpl-close-modal>Save</button>`,
      });
    }
    if (event.target.closest('[data-org-reset]')) {
      ui.openModal({
        title: 'Reset organisation profile',
        body: '<p>Destructive confirmation for design review only.</p>',
        actions: `<button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-tpl-close-modal>Cancel</button>
          <button type="button" class="ri-ds-btn ri-ds-btn--danger" data-tpl-close-modal>Reset</button>`,
      });
    }
  });
}

const RENDERERS = {
  publications: mountPublications,
  obligations: mountObligations,
  'ai-findings': mountAiFindings,
  assessments: mountAssessments,
  calendar: mountCalendar,
  'ask-ri': mountAskRi,
  organisation: mountOrganisation,
};

export function mountTemplatesShowcase() {
  const root = document.getElementById('ri-ds-tpl-root');
  let pageHost;
  let ui;

  function shell() {
    const active = currentRoute();
    root.innerHTML = `
      <div class="ri-ds-tpl">
        <div class="ri-ds-tpl__banner">Phase B local page templates · demonstration only · not operational · Market Intelligence excluded</div>
        <div class="ri-ds-tpl__shell">
          <nav class="ri-ds-tpl__nav" aria-label="Page templates">
            <h1>FORGENIQ</h1>
            <p class="ri-ds-tpl__nav-sub">Phase B · page templates</p>
            ${TEMPLATES.map(
              (t) =>
                `<a href="#/${t.id}" class="${active === t.id ? 'is-active' : ''}" data-tpl-nav="${t.id}">${t.label}<br><span style="font-size:11px;opacity:.75">${t.template}</span></a>`,
            ).join('')}
            <p class="ri-ds-tpl__nav-note">Template 1 (Command Centre / dashboard) is already approved and intentionally omitted. Component showcase: <a class="ri-ds-link ri-ds-link--nav" href="/design-lab/regulatory-intelligence/design-system/showcase/">DS-001–016</a></p>
          </nav>
          <main class="ri-ds-tpl__main" data-tpl-page></main>
        </div>
      </div>
    `;
    pageHost = root.querySelector('[data-tpl-page]');
    ui = createOverlayApi(root);
    renderPage();
  }

  function renderPage() {
    const id = currentRoute();
    root.querySelectorAll('[data-tpl-nav]').forEach((a) => {
      a.classList.toggle('is-active', a.getAttribute('data-tpl-nav') === id);
    });
    pageHost.innerHTML = '';
    RENDERERS[id](pageHost, ui);
  }

  shell();
  window.addEventListener('hashchange', renderPage);
  if (!location.hash) location.hash = '#/publications';
}
