/**
 * Collapsible left-hand navigation for connected Design Lab.
 */
import { navIcon } from './nav-icons.js';
import { persistSectionCollapse, readCollapsedSectionSet } from './shell-nav-preferences.js';

export const SIDE_NAV = [
  { id: 'dashboard', label: 'Dashboard', path: 'dashboard', icon: 'layoutDashboard' },
  { id: 'ask-ri', label: 'Ask RI', path: 'ask-ri', icon: 'sparkles' },
  {
    id: 'horizon',
    label: 'Horizon Scanning',
    icon: 'radar',
    items: [
      { path: 'horizon', label: 'Horizon Overview', icon: 'radar' },
      { path: 'feed', label: 'Regulatory Feed', icon: 'rss' },
      { path: 'calendar', label: 'Regulatory Calendar', icon: 'calendarDays' },
      { path: 'horizon', label: 'Consultation Tracker', hash: '#consultations', icon: 'messagesSquare' },
      { path: 'horizon', label: 'Watchlists', hash: '#watchlists', icon: 'bookmark' },
      { path: 'landscape', label: 'Regulatory Landscape', icon: 'globe' },
    ],
  },
  {
    id: 'ri',
    label: 'Regulatory Intelligence',
    icon: 'files',
    items: [
      { path: 'library', label: 'Publications', icon: 'files' },
      { path: 'changes', label: 'Regulatory Changes', icon: 'gitCompareArrows' },
      {
        id: 'findings-triage',
        label: 'Findings & Triage',
        icon: 'listFilter',
        path: 'triage/all',
        children: [
          { path: 'triage/all', label: 'All Findings', icon: 'layers' },
          { path: 'triage/ai-findings', label: 'AI Findings', icon: 'sparkles' },
          { path: 'triage/verified-obligations', label: 'Verified Obligations', icon: 'clipboardCheck' },
          { path: 'triage/non-obligations', label: 'Non-Obligations', icon: 'fileX' },
          { path: 'triage/rejected', label: 'Rejected Findings', icon: 'circleX' },
          { path: 'triage/exceptions', label: 'Exceptions', icon: 'circleAlert' },
          { path: 'triage/not-applicable', label: 'Not Applicable', icon: 'ban' },
        ],
      },
      { path: 'obligations', label: 'Obligations', icon: 'clipboardList' },
      { path: 'assessments', label: 'Impact Assessments', icon: 'chartNoAxesCombined' },
    ],
  },
  {
    id: 'rc',
    label: 'Risk & Controls',
    icon: 'shieldAlert',
    items: [
      { path: 'risks', label: 'Risks', icon: 'shieldAlert' },
      { path: 'controls', label: 'Controls', icon: 'shieldCheck' },
      { path: 'policies', label: 'Policies', icon: 'bookOpen' },
      { path: 'assurance', label: 'Assurance', icon: 'clipboardCheck' },
      { path: 'issues', label: 'Issues & Remediation', icon: 'circleAlert' },
      { path: 'evidence', label: 'Evidence', icon: 'folderCheck' },
    ],
  },
  {
    id: 'work',
    label: 'Work',
    icon: 'listTodo',
    items: [
      { path: 'my-tasks', label: 'My Tasks', icon: 'listTodo' },
      { path: 'approval', label: 'Reviews & Approvals', icon: 'checkCheck' },
      { path: 'notifications', label: 'Attention Centre', icon: 'inbox' },
      { path: 'notifications', label: 'Notifications', hash: '#inbox', icon: 'bell' },
    ],
  },
  { id: 'reports', label: 'Reports', path: 'reports', icon: 'chartColumn' },
  {
    id: 'admin',
    label: 'Administration',
    icon: 'settings',
    items: [
      { path: 'admin/organisation', label: 'Organisation', icon: 'building2' },
      { path: 'admin/sources', label: 'Regulatory Sources', icon: 'database' },
      { path: 'admin/classification-policy', label: 'Classification Policy', icon: 'tags' },
      { path: 'admin/health', label: 'Health', icon: 'activity' },
      { path: 'admin/qa', label: 'Quality Assurance', icon: 'badgeCheck' },
      { path: 'admin/readiness', label: 'Readiness', icon: 'gauge' },
      { path: 'admin', label: 'Platform overview', icon: 'layoutGrid' },
      { path: 'ingestion', label: 'Ingestion (ops)', icon: 'download' },
      { path: 'ai-operations', label: 'AI Operations (ops)', icon: 'brainCircuit' },
    ],
  },
];

/** Standalone Risk & Controls product — reuses the same connected routes and APIs. */
export const SIDE_NAV_STANDALONE_RC = [
  { id: 'dashboard', label: 'Dashboard', path: 'dashboard', icon: 'layoutDashboard' },
  { id: 'risks-reg', label: 'Risk Register', path: 'risks', icon: 'shieldAlert' },
  { id: 'assessments', label: 'Risk Assessments', path: 'assessments', icon: 'chartNoAxesCombined' },
  { id: 'appetite', label: 'Risk Appetite & Tolerance', path: 'reports', hash: '#risk-controls', icon: 'gauge' },
  { id: 'controls-reg', label: 'Control Register', path: 'controls', icon: 'shieldCheck' },
  { id: 'policies', label: 'Policies', path: 'policies', icon: 'bookOpen' },
  { id: 'assurance', label: 'Assurance', path: 'assurance', icon: 'clipboardCheck' },
  { id: 'issues', label: 'Issues & Remediation', path: 'issues', icon: 'circleAlert' },
  { id: 'evidence', label: 'Evidence', path: 'evidence', icon: 'folderCheck' },
  { id: 'indicators', label: 'Risk & Control Indicators', path: 'reports', hash: '#risk-controls', icon: 'activity' },
  { id: 'reports', label: 'Reports', path: 'reports/risk-controls', icon: 'chartColumn' },
  {
    id: 'work',
    label: 'Work',
    icon: 'listTodo',
    items: [
      { path: 'my-tasks', label: 'My Tasks', icon: 'listTodo' },
      { path: 'approval', label: 'Reviews & Approvals', icon: 'checkCheck' },
    ],
  },
  {
    id: 'admin',
    label: 'Administration',
    icon: 'settings',
    items: [
      { path: 'admin/organisation', label: 'Organisation', icon: 'building2' },
      { path: 'admin/health', label: 'Health', icon: 'activity' },
      { path: 'admin/qa', label: 'Quality Assurance', icon: 'badgeCheck' },
    ],
  },
];

export function readProductShellMode() {
  const meta = document.querySelector('meta[name="forgeniq-product"]');
  const value = meta?.getAttribute('content')?.trim();
  return value === 'risk_controls' ? 'risk_controls' : 'regulatory_intelligence';
}

export function sideNavForProduct(productMode) {
  return productMode === 'risk_controls' ? SIDE_NAV_STANDALONE_RC : SIDE_NAV;
}

export function sideNavHref(item) {
  if (item.hash && item.hash.startsWith('#')) {
    const segment = item.hash.slice(1);
    return `#/${item.path}/${segment}`;
  }
  return `#/${item.path}`;
}

function iconSpan(name, label) {
  return `<span class="ri-sidebar__icon" title="${label}">${navIcon(name)}</span>`;
}

function linkLabel(label, iconName) {
  return `${iconSpan(iconName || 'link', label)}<span class="ri-sidebar__label">${label}</span>`;
}

function nestChevron(open) {
  return `<span class="ri-sidebar__nest-chevron" aria-hidden="true">${navIcon(open ? 'chevronDown' : 'chevronRight')}</span>`;
}

function routeMatchesItem(routeKey, it) {
  const hashSeg = it.hash?.startsWith('#') ? it.hash.slice(1) : null;
  const subPath = hashSeg ? `${it.path}/${hashSeg}` : it.path;
  return (
    routeKey === subPath ||
    routeKey.startsWith(`${subPath}/`) ||
    (hashSeg == null && (routeKey === it.path || routeKey.startsWith(`${it.path}/`)))
  );
}

function nestChildActive(routeKey, nest) {
  return (nest.children || []).some((child) => routeMatchesItem(routeKey, child));
}

function renderNestItem(nest, routeKey, collapsed) {
  const childActive = nestChildActive(routeKey, nest);
  // Auto-expand when a child route is active; otherwise honour persisted preference.
  const nestOpen = childActive || !collapsed.has(nest.id);
  const parentActive = childActive || routeKey === nest.path;
  const children = (nest.children || [])
    .map((it) => {
      const href = sideNavHref(it);
      const active = routeMatchesItem(routeKey, it);
      return `<a class="ri-sidebar__sublink ri-sidebar__nestedlink${active ? ' is-active' : ''}" href="${href}" data-nav-link="${it.path}" title="${it.label}">${linkLabel(it.label, it.icon)}</a>`;
    })
    .join('');
  return `<div class="ri-sidebar__nest" data-nav-nest="${nest.id}">
    <div class="ri-sidebar__nest-row">
      <a class="ri-sidebar__sublink ri-sidebar__nest-parent${parentActive ? ' is-active' : ''}" href="#/${nest.path}" data-nav-link="${nest.path}" title="${nest.label}">
        ${linkLabel(nest.label, nest.icon)}
      </a>
      <button type="button" class="ri-sidebar__nest-toggle" data-nav-nest-collapse="${nest.id}" aria-expanded="${nestOpen}" aria-label="${nestOpen ? 'Collapse' : 'Expand'} ${nest.label}" title="${nestOpen ? 'Collapse' : 'Expand'} ${nest.label}">
        ${nestChevron(nestOpen)}
      </button>
    </div>
    <div class="ri-sidebar__nest-children" role="group" aria-label="${nest.label} queues" ${nestOpen ? '' : 'hidden'}>${children}</div>
  </div>`;
}

function renderSectionItem(it, routeKey, collapsed) {
  if (it.children?.length) {
    return renderNestItem(it, routeKey, collapsed);
  }
  const href = sideNavHref(it);
  const hashSeg = it.hash?.startsWith('#') ? it.hash.slice(1) : null;
  const key = it.hash ? `${it.path}${it.hash}` : it.path;
  const active = routeMatchesItem(routeKey, it);
  return `<a class="ri-sidebar__sublink${active ? ' is-active' : ''}" href="${href}" data-nav-link="${key}" title="${it.label}">${linkLabel(it.label, it.icon)}</a>`;
}

function sectionHasActiveChild(section, routeKey) {
  return (section.items || []).some((it) => {
    if (it.children?.length) {
      return nestChildActive(routeKey, it) || routeKey === it.path || routeKey.startsWith(`${it.path}/`);
    }
    return routeMatchesItem(routeKey, it);
  });
}

export function renderSidebarNav(routeKey, collapsedGroups, productMode = readProductShellMode()) {
  const collapsed = collapsedGroups || readCollapsedSectionSet();
  let html = '';
  let groupIndex = 0;
  for (const section of sideNavForProduct(productMode)) {
    if (section.path && !section.items) {
      const active = routeKey === section.path || routeKey.startsWith(`${section.path}/`);
      html += `<a class="ri-sidebar__link${active ? ' is-active' : ''}" href="#/${section.path}" data-nav-link="${section.path}" title="${section.label}">${linkLabel(section.label, section.icon)}</a>`;
      continue;
    }
    groupIndex += 1;
    const childActive = sectionHasActiveChild(section, routeKey);
    // Auto-open parent Regulatory Intelligence section when a triage nest child is active.
    const forceSectionOpen = childActive;
    const open = forceSectionOpen || !collapsed.has(section.id);
    const links = section.items.map((it) => renderSectionItem(it, routeKey, collapsed)).join('');
    html += `
      <section class="ri-sidebar__group${groupIndex > 1 ? ' ri-sidebar__group--divider' : ''}" data-nav-section="${section.id}">
        <button type="button" class="ri-sidebar__group-btn${childActive ? ' is-active' : ''}" data-nav-collapse="${section.id}" aria-expanded="${open}" title="${section.label}">
          ${iconSpan(section.icon, section.label)}
          <span class="ri-sidebar__section-label">${section.label}</span>
          <span class="ri-sidebar__caret" aria-hidden="true">${open ? '▾' : '▸'}</span>
        </button>
        <div class="ri-sidebar__children" ${open ? '' : 'hidden'}>${links}</div>
      </section>`;
  }
  return html;
}

export function bindSidebarNav(handlers = {}) {
  document.querySelectorAll('[data-nav-collapse]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-nav-collapse');
      const panel = btn.parentElement?.querySelector('.ri-sidebar__children');
      if (!panel) return;
      const open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      const caret = btn.querySelector('.ri-sidebar__caret');
      if (caret) caret.textContent = open ? '▾' : '▸';
      persistSectionCollapse(id, open);
      handlers.onToggle?.(id, open);
    });
  });

  document.querySelectorAll('[data-nav-nest-collapse]').forEach((btn) => {
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const id = btn.getAttribute('data-nav-nest-collapse');
      const nest = btn.closest('[data-nav-nest]');
      const panel = nest?.querySelector('.ri-sidebar__nest-children');
      if (!panel || !id) return;
      const open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', `${open ? 'Collapse' : 'Expand'} ${nest?.querySelector('.ri-sidebar__nest-parent')?.getAttribute('title') || 'submenu'}`);
      const chevron = btn.querySelector('.ri-sidebar__nest-chevron');
      if (chevron) chevron.innerHTML = navIcon(open ? 'chevronDown' : 'chevronRight');
      persistSectionCollapse(id, open);
      handlers.onToggle?.(id, open);
    });
  });
}
