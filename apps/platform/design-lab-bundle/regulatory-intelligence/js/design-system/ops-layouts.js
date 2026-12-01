/**
 * Phase C structural layout primitives — mirror approved Phase B templates (b53c9d6).
 * Operational pages only. Do not import into Market Intelligence or Concept 1 dashboard.
 */

import { dsIcons } from './icons.js';
import { esc } from '../components.js';

export function tplPageHead({ kicker, title, desc, demo = false }) {
  return `<header class="ri-ds-page-head">
    ${kicker ? `<p class="ri-ds-page-kicker">${esc(kicker)}</p>` : ''}
    <h1 class="ri-ds-page-title">${esc(title)}</h1>
    ${desc ? `<p class="ri-ds-page-desc">${desc}</p>` : ''}
    ${demo ? `<span class="ri-ds-page-demo">Demonstration data · not operational</span>` : ''}
  </header>`;
}

export function tplSummaryCards(items = []) {
  if (!items.length) return '';
  return `<div class="ri-ds-summary">${items
    .map(
      ([label, value]) =>
        `<div class="ri-ds-summary__card"><div class="ri-ds-summary__label">${esc(label)}</div><div class="ri-ds-summary__value">${esc(String(value))}</div></div>`,
    )
    .join('')}</div>`;
}

export function tplSearch({
  id,
  placeholder = 'Search…',
  ariaLabel = 'Search',
  value = '',
  attrs = '',
  compact = false,
  full = false,
}) {
  const size = full ? ' ri-ds-search--full' : compact ? ' ri-ds-search--compact' : '';
  return `<div class="ri-ds-search${size}">
    <span class="ri-ds-search__icon">${dsIcons.search}</span>
    <input class="ri-ds-search__input" type="search" id="${esc(id)}" placeholder="${esc(placeholder)}" aria-label="${esc(ariaLabel)}" value="${esc(value)}" ${attrs} />
  </div>`;
}

export function tplToolbar(innerHtml) {
  return `<div class="ri-ds-toolbar">${innerHtml}</div>`;
}

export function tplFilterChips(filters = [], selectedId = 'ALL', attr = 'data-tpl-filter') {
  return `<div class="ri-ds-filter-bar" role="group" aria-label="Filters">
    ${filters
      .map((f) => {
        const id = f.id;
        const selected = selectedId === id;
        const count = f.count != null ? ` (${f.count})` : '';
        return `<button type="button" class="ri-ds-filter-chip${selected ? ' is-selected' : ''}" ${attr}="${esc(id)}" aria-pressed="${selected}">${esc(f.label)}${count}</button>`;
      })
      .join('')}
  </div>`;
}

export function tplBadge(kind, label) {
  const k = String(kind || 'default')
    .toLowerCase()
    .replace(/\s+/g, '-');
  return `<span class="ri-ds-badge ri-ds-badge--${esc(k)}"><span class="ri-ds-badge__dot" aria-hidden="true"></span>${esc(label || kind)}</span>`;
}

export function tplBtn(label, { variant = 'secondary', attrs = '', type = 'button' } = {}) {
  return `<button type="${esc(type)}" class="ri-ds-btn ri-ds-btn--${esc(variant)}" ${attrs}>${label}</button>`;
}

export function tplSelectNative({ id, label, options = [], value = '', attrs = '', className = '' }) {
  const opts = options
    .map((o) => {
      const v = typeof o === 'string' ? o : o.value;
      const lab = typeof o === 'string' ? o : o.label;
      const sel = String(v) === String(value) ? ' selected' : '';
      return `<option value="${esc(v)}"${sel}>${esc(lab)}</option>`;
    })
    .join('');
  return `<label class="ri-ds-field ri-ds-field--inline">
    ${label ? `<span class="ri-ds-field__label">${esc(label)}</span>` : ''}
    <select id="${esc(id)}" class="ri-ds-select ${esc(className)}" ${attrs}>${opts}</select>
  </label>`;
}

export function tplPagination({ meta = '', page = 1, totalPages = 1 } = {}) {
  return `<div class="ri-ds-pagination">
    <div class="ri-ds-pagination__meta">${meta}</div>
    <div class="ri-ds-pagination__controls">
      <button type="button" class="ri-ds-page-btn" disabled aria-label="Previous">${dsIcons.chevronLeft}</button>
      <button type="button" class="ri-ds-page-btn is-current" aria-current="page">${esc(String(page))}</button>
      ${totalPages > 1 ? `<button type="button" class="ri-ds-page-btn" disabled>${esc(String(totalPages))}</button>` : ''}
      <button type="button" class="ri-ds-page-btn" disabled aria-label="Next">${dsIcons.chevronRight}</button>
    </div>
  </div>`;
}

export function tplPubCard({
  id,
  regulator,
  type,
  title,
  summary,
  statusHtml = '',
  published = '',
  href = '#',
  metaExtra = '',
  actions = '',
  searchText = '',
}) {
  return `<article class="ri-ds-pub-card" data-library-card data-library-row data-search="${esc(searchText)}" data-ri-detail-row="publication" data-ri-detail-id="${esc(id)}">
    <div class="ri-ds-pub-card__reg">${esc(regulator || '—')}${type ? ` · ${esc(type)}` : ''}</div>
    <a class="ri-ds-link ri-ds-link--title ri-link-title" href="${esc(href)}">${esc(title)}</a>
    ${summary ? `<p class="ri-ds-pub-card__summary">${esc(summary)}</p>` : ''}
    <div class="ri-ds-pub-card__meta">
      ${statusHtml}
      ${published ? `<span class="ri-ds-link-meta" style="margin:0">Published ${esc(published)}</span>` : ''}
      ${metaExtra}
      ${actions}
    </div>
  </article>`;
}

export function tplPubGrid(cardsHtml) {
  return `<div class="ri-ds-pub-grid" style="margin-top:14px">${cardsHtml}</div>`;
}

export function tplTableShell({ toolbar = '', thead = '', tbody = '', pagination = '', emptyHtml = '' }) {
  const body = tbody || emptyHtml;
  return `<div class="ri-ds-table-shell">
    ${toolbar ? `<div class="ri-ds-table-toolbar">${toolbar}</div>` : ''}
    <div class="ri-ds-table-wrap">
      <table class="ri-ds-table">
        ${thead ? `<thead>${thead}</thead>` : ''}
        <tbody>${body}</tbody>
      </table>
    </div>
    ${pagination}
  </div>`;
}

export function tplWorkspace({ primaryHtml, asideHtml }) {
  return `<div class="ri-ds-workspace">${primaryHtml}${
    asideHtml
      ? `<aside class="ri-ds-panel">${asideHtml}</aside>`
      : ''
  }</div>`;
}

export function tplPanel({ title, body }) {
  return `<section class="ri-ds-panel">
    ${title ? `<h3 class="ri-ds-panel__title">${esc(title)}</h3>` : ''}
    ${body}
  </section>`;
}

export function tplStage(steps = []) {
  return `<div class="ri-ds-stage">${steps
    .map((s) => {
      const cls = s.active ? ' is-active' : s.done ? ' is-done' : '';
      return `<span class="ri-ds-stage__step${cls}">${esc(s.label)}</span>`;
    })
    .join('')}</div>`;
}

export function tplSegment(options = [], selected = '', attr = 'data-tpl-segment') {
  return `<div class="ri-ds-segment" role="group">
    ${options
      .map((o) => {
        const id = o.id || o;
        const label = o.label || o;
        const on = selected === id;
        return `<button type="button" class="ri-ds-segment__btn${on ? ' is-selected' : ''}" ${attr}="${esc(id)}" aria-pressed="${on}">${esc(label)}</button>`;
      })
      .join('')}
  </div>`;
}

export function tplSettingsGrid(panelsHtml) {
  return `<div class="ri-ds-settings-grid">${panelsHtml}</div>`;
}

export function tplChatWorkspace({ threadHtml, composeHtml, suggestionsHtml = '', evidenceHtml = '' }) {
  return `<div class="ri-ds-workspace">
    <section class="ri-ds-panel ri-ds-chat">
      <div class="ri-ds-chat__thread">${threadHtml}</div>
      <div class="ri-ds-chat__compose">${composeHtml}</div>
      ${suggestionsHtml}
    </section>
    <aside class="ri-ds-panel">
      <h3 class="ri-ds-panel__title">Evidence &amp; provenance</h3>
      ${evidenceHtml}
    </aside>
  </div>`;
}

export function tplEmpty({ title, hint = '' }) {
  return `<div class="ri-ds-empty"><div class="ri-ds-empty__title">${esc(title)}</div>${
    hint ? `<p class="ri-ds-empty__hint">${esc(hint)}</p>` : ''
  }</div>`;
}

export function tplRegisterDetailAside({ title, idLabel, metaHtml = '', bodyHtml = '', actionsHtml = '' }) {
  return `<h3 class="ri-ds-panel__title">Record detail</h3>
    <a class="ri-ds-link ri-ds-link--title ri-link-title" href="${esc(idLabel.href || '#')}">${esc(title)}</a>
    <p class="ri-ds-link-meta">${esc(idLabel.text || '')}</p>
    ${metaHtml ? `<div class="ri-ds-badge-row" style="margin:12px 0">${metaHtml}</div>` : ''}
    <div class="ri-ds-prose">${bodyHtml}</div>
    ${actionsHtml ? `<div class="ri-ds-btn-row" style="margin-top:14px">${actionsHtml}</div>` : ''}`;
}

/** Collapsible record-detail drawer (RI-DS-017) — closed by default so the register uses full width. */
export function tplRegisterDetailDrawer({ title = 'Record detail', bodyHtml = '', open = false } = {}) {
  const openAttr = open ? ' class="ri-ds-drawer-root is-open" data-ri-register-drawer' : ' class="ri-ds-drawer-root" data-ri-register-drawer hidden';
  return `<div${openAttr}>
    <button type="button" class="ri-ds-drawer-root__scrim" data-ri-register-drawer-close aria-label="Close detail drawer"></button>
    <aside class="ri-ds-drawer" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <header class="ri-ds-drawer__head" style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px">
        <h3 class="ri-ds-modal__title" data-ri-register-drawer-title>${esc(title)}</h3>
        <button type="button" class="ri-ds-modal__close" data-ri-register-drawer-close aria-label="Close">${dsIcons.x}</button>
      </header>
      <div data-ri-register-drawer-body>${bodyHtml || tplEmpty({ title: 'No record selected' })}</div>
    </aside>
  </div>`;
}

/** Full enterprise-register page shell — full-width table; detail opens in a drawer (RI-DS-017). */
export function tplEnterpriseRegisterPage({
  title,
  desc,
  demo = false,
  banners = '',
  summaryItems = [],
  toolbar = '',
  thead = '',
  tbody = '',
  primaryHtml = '',
  emptyTitle = 'No records',
  emptyHint = '',
  detailHtml = '',
  extra = '',
  paginationMeta = '',
}) {
  const primary =
    primaryHtml ||
    (tbody
      ? tplTableShell({
          toolbar,
          thead,
          tbody,
          pagination: tplPagination({ meta: paginationMeta || 'Showing register rows' }),
        })
      : tplEmpty({ title: emptyTitle, hint: emptyHint }));
  const drawerBody =
    detailHtml || `<h3 class="ri-ds-panel__title">Record detail</h3>${tplEmpty({ title: 'No record selected' })}`;
  return `<div data-tpl="enterprise-register" data-ri-register-layout="full">
    ${tplPageHead({ kicker: 'Enterprise Register', title, desc, demo })}
    ${banners}
    ${tplSummaryCards(summaryItems)}
    <div class="ri-ds-register-actions" style="margin:0 0 10px;display:flex;justify-content:flex-end">
      <button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-ri-open-register-drawer-btn>Open record detail</button>
    </div>
    <div class="ri-ds-register-full">${primary}</div>
    ${tplRegisterDetailDrawer({ title: 'Record detail', bodyHtml: drawerBody, open: false })}
    ${extra}
  </div>`;
}

/** Administration workspace page shell (Phase B Organisation Settings pattern). */
export function tplAdministrationPage({ title, desc, demo = false, banners = '', toolbar = '', panelsHtml = '', extra = '' }) {
  return `<div data-tpl="administration-workspace">
    ${tplPageHead({ kicker: 'Administration Workspace', title, desc, demo })}
    ${banners}
    ${toolbar ? tplToolbar(toolbar) : ''}
    ${panelsHtml ? tplSettingsGrid(panelsHtml) : ''}
    ${extra}
  </div>`;
}

/** Intelligence library–style overview shell for horizon / landscape style pages. */
export function tplIntelligenceOverviewPage({
  title,
  desc,
  demo = false,
  banners = '',
  toolbar = '',
  summaryItems = [],
  bodyHtml = '',
  asideHtml = '',
}) {
  return `<div data-tpl="intelligence-library">
    ${tplPageHead({ kicker: 'Intelligence Library', title, desc, demo })}
    ${banners}
    ${toolbar ? tplToolbar(toolbar) : ''}
    ${tplSummaryCards(summaryItems)}
    ${
      asideHtml
        ? tplWorkspace({ primaryHtml: bodyHtml, asideHtml })
        : `<div class="ri-ds-panel" style="margin-top:14px">${bodyHtml}</div>`
    }
  </div>`;
}

/** Workflow workspace shell for assurance / multi-stage operational pages. */
export function tplWorkflowPage({
  title,
  desc,
  demo = false,
  banners = '',
  stages = [],
  summaryItems = [],
  primaryHtml = '',
  asideHtml = '',
  /** When true, detail opens in a collapsible drawer so the primary pane stays full-width (RI-DS-017). */
  detailInDrawer = false,
  extra = '',
}) {
  const body = detailInDrawer
    ? `<div class="ri-ds-register-full">${primaryHtml}</div>
      ${tplRegisterDetailDrawer({ title: 'Record detail', bodyHtml: asideHtml, open: false })}`
    : tplWorkspace({ primaryHtml, asideHtml });
  return `<div data-tpl="workflow-workspace"${detailInDrawer ? ' data-ri-register-layout="full"' : ''}>
    ${tplPageHead({ kicker: 'Workflow Workspace', title, desc, demo })}
    ${banners}
    ${stages.length ? tplStage(stages) : ''}
    ${tplSummaryCards(summaryItems)}
    ${body}
    ${extra}
  </div>`;
}

/** Review workspace shell for intake / triage-adjacent registers. */
export function tplReviewPage({
  title,
  desc,
  demo = false,
  banners = '',
  summaryItems = [],
  toolbar = '',
  primaryHtml = '',
  asideHtml = '',
  extra = '',
}) {
  return `<div data-tpl="review-workspace">
    ${tplPageHead({ kicker: 'Review Workspace', title, desc, demo })}
    ${banners}
    ${tplSummaryCards(summaryItems)}
    ${toolbar ? tplToolbar(toolbar) : ''}
    ${tplWorkspace({ primaryHtml, asideHtml })}
    ${extra}
  </div>`;
}
