/**
 * Local-only interactive component showcase (Phase A / Approval Gate A).
 * Demonstration content only — not linked from operational RI navigation.
 */

import { dsIcons } from './icons.js';
import { mountSelect } from './components/select.js';
import { mountDatePicker } from './components/date-picker.js';

const DEMO_ROWS = [
  {
    id: 'F-1042',
    title: 'Client money reconciliation timing',
    regulator: 'FCA',
    status: 'pending',
    priority: 'high',
    detail: 'Demonstration finding for design review. Not a live operational record.',
  },
  {
    id: 'F-1043',
    title: 'Operational resilience self-assessment',
    regulator: 'PRA',
    status: 'verified',
    priority: 'med',
    detail: 'Demonstration finding for design review.',
  },
  {
    id: 'F-1044',
    title: 'Outsourcing notification threshold',
    regulator: 'FCA',
    status: 'open',
    priority: 'low',
    detail: 'Demonstration finding for design review.',
  },
  {
    id: 'F-1045',
    title: 'Board MI attestation cadence',
    regulator: 'PRA',
    status: 'rejected',
    priority: 'high',
    detail: 'Demonstration finding for design review.',
  },
  {
    id: 'F-1046',
    title: 'Consumer Duty outcome testing',
    regulator: 'FCA',
    status: 'progress',
    priority: 'med',
    detail: 'Demonstration finding for design review.',
  },
];

const SECTIONS = [
  ['ds-001', 'DS-001 Search bars'],
  ['ds-002', 'DS-002 Selection controls'],
  ['ds-003', 'DS-003 Multi-select'],
  ['ds-004', 'DS-004 Filters'],
  ['ds-005', 'DS-005 Date controls'],
  ['ds-006', 'DS-006 Buttons'],
  ['ds-007', 'DS-007 Data tables'],
  ['ds-008', 'DS-008 Pagination'],
  ['ds-009', 'DS-009 Forms'],
  ['ds-010', 'DS-010 Status indicators'],
  ['ds-011', 'DS-011 Tabs & navigation'],
  ['ds-012', 'DS-012 Modals'],
  ['ds-013', 'DS-013 Drawers & panels'],
  ['ds-014', 'DS-014 Loading states'],
  ['ds-015', 'DS-015 Empty & error'],
  ['ds-016', 'DS-016 Hyperlinks'],
];

function badge(kind, label) {
  return `<span class="ri-ds-badge ri-ds-badge--${kind}"><span class="ri-ds-badge__dot" aria-hidden="true"></span>${label}</span>`;
}

function card(label, body, meta = '') {
  return `<div class="ri-ds-card"><div class="ri-ds-card__label">${label}</div>${body}${meta ? `<div class="ri-ds-card__meta">${meta}</div>` : ''}</div>`;
}

function mountSearchDemo(host) {
  const suggestions = [
    'Client money',
    'Consumer Duty',
    'Operational resilience',
    'Outsourcing',
    'SYSC',
  ];

  host.innerHTML = `
    <div class="ri-ds-demo-grid ri-ds-demo-grid--2">
      ${card(
        'Standard',
        `<div class="ri-ds-search ri-ds-search--full" data-search="standard">
          <span class="ri-ds-search__icon">${dsIcons.search}</span>
          <input class="ri-ds-search__input" type="search" placeholder="Search obligations…" aria-label="Standard search" />
        </div>`,
      )}
      ${card(
        'With clear + result count',
        `<div class="ri-ds-search ri-ds-search--full" data-search="count">
          <span class="ri-ds-search__icon">${dsIcons.search}</span>
          <input class="ri-ds-search__input" type="search" placeholder="Search findings…" aria-label="Search with count" value="duty" />
          <span class="ri-ds-search__count" data-count>12 results</span>
          <button type="button" class="ri-ds-search__clear" data-clear aria-label="Clear search">${dsIcons.x}</button>
        </div>`,
      )}
      ${card(
        'Suggestions',
        `<div class="ri-ds-search ri-ds-search--full" data-search="suggest">
          <span class="ri-ds-search__icon">${dsIcons.search}</span>
          <input class="ri-ds-search__input" type="search" placeholder="Type to see suggestions…" aria-label="Search with suggestions" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="ri-ds-suggest-list" />
          <ul class="ri-ds-search__suggest" id="ri-ds-suggest-list" role="listbox" hidden></ul>
        </div>`,
        'Demonstration suggestions only',
      )}
      ${card(
        'Loading + compact',
        `<div class="ri-ds-btn-row">
          <div class="ri-ds-search ri-ds-search--compact" data-search="loading">
            <span class="ri-ds-search__icon">${dsIcons.search}</span>
            <input class="ri-ds-search__input" type="search" placeholder="Compact search" aria-label="Compact search" />
            <span class="ri-ds-search__spin" data-spin aria-hidden="true">${dsIcons.loader}</span>
          </div>
          <button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-toggle-loading>Toggle loading</button>
        </div>`,
      )}
    </div>
  `;

  const suggestRoot = host.querySelector('[data-search="suggest"]');
  const suggestInput = suggestRoot.querySelector('input');
  const suggestList = suggestRoot.querySelector('.ri-ds-search__suggest');

  function renderSuggest() {
    const q = suggestInput.value.trim().toLowerCase();
    const matches = suggestions.filter((s) => s.toLowerCase().includes(q)).slice(0, 5);
    if (!q || !matches.length) {
      suggestList.hidden = true;
      suggestInput.setAttribute('aria-expanded', 'false');
      suggestList.innerHTML = '';
      return;
    }
    suggestList.hidden = false;
    suggestInput.setAttribute('aria-expanded', 'true');
    suggestList.innerHTML = matches
      .map((s, i) => `<li role="option" tabindex="-1" data-opt="${s}" aria-selected="${i === 0 ? 'true' : 'false'}">${s}</li>`)
      .join('');
  }

  suggestInput.addEventListener('input', renderSuggest);
  suggestList.addEventListener('click', (event) => {
    const opt = event.target.closest('[data-opt]');
    if (!opt) return;
    suggestInput.value = opt.getAttribute('data-opt');
    suggestList.hidden = true;
  });

  host.querySelector('[data-clear]')?.addEventListener('click', () => {
    const input = host.querySelector('[data-search="count"] input');
    input.value = '';
    host.querySelector('[data-count]').textContent = '0 results';
    input.focus();
  });

  host.querySelector('[data-toggle-loading]')?.addEventListener('click', () => {
    host.querySelector('[data-spin]')?.classList.toggle('is-active');
  });
}

function mountFilterDemo(host) {
  const filters = [
    { id: 'ALL', label: 'All', count: 212 },
    { id: 'AWAITING', label: 'Awaiting first review', count: 96 },
    { id: 'VERIFIED', label: 'Verified (regulatory)', count: 0 },
    { id: 'VERIFIED_UAT', label: 'Verified (UAT)', count: 41 },
    { id: 'NEEDS', label: 'Needs Review', count: 112 },
    { id: 'REJECTED', label: 'Rejected', count: 59 },
  ];
  let selected = 'ALL';
  let view = 'register';
  const removable = new Set(['FCA', 'High priority']);

  function render() {
    host.innerHTML = `
      <div class="ri-ds-demo-grid">
        ${card(
          'Persistent active filter chips (WDG-017 pattern)',
          `<div class="ri-ds-filter-bar" role="group" aria-label="Demonstration triage filters">
            ${filters
              .map(
                (f) =>
                  `<button type="button" class="ri-ds-filter-chip ${selected === f.id ? 'is-selected' : ''}" data-filter="${f.id}" aria-pressed="${selected === f.id ? 'true' : 'false'}">${f.label} (${f.count})</button>`,
              )
              .join('')}
          </div>
          <div class="ri-ds-card__meta">Selected state: <strong style="color:var(--ri-ds-gold)">${selected}</strong> — persists after mouse leave</div>`,
        )}
        ${card(
          'Segmented control + removable active filters',
          `<div class="ri-ds-segment" role="group" aria-label="View mode">
            <button type="button" class="ri-ds-segment__btn ${view === 'register' ? 'is-selected' : ''}" data-seg="register" aria-pressed="${view === 'register'}">Register</button>
            <button type="button" class="ri-ds-segment__btn ${view === 'board' ? 'is-selected' : ''}" data-seg="board" aria-pressed="${view === 'board'}">Board</button>
            <button type="button" class="ri-ds-segment__btn ${view === 'timeline' ? 'is-selected' : ''}" data-seg="timeline" aria-pressed="${view === 'timeline'}">Timeline</button>
          </div>
          <div class="ri-ds-active-filters">
            <span class="ri-ds-field__label">Active filters (${removable.size})</span>
            ${[...removable]
              .map(
                (f) =>
                  `<span class="ri-ds-chip">${f}<button type="button" class="ri-ds-chip__remove" data-remove-filter="${f}" aria-label="Remove ${f}">${dsIcons.x}</button></span>`,
              )
              .join('') || '<span class="ri-ds-field__hint">None</span>'}
            <button type="button" class="ri-ds-btn ri-ds-btn--tertiary" data-clear-filters style="min-height:28px;padding:4px 8px;font-size:12px">Clear all</button>
          </div>
          <details style="margin-top:12px">
            <summary style="cursor:pointer;color:var(--ri-ds-gold)">Advanced filter panel</summary>
            <div class="ri-ds-adv-panel">
              <div class="ri-ds-field"><label class="ri-ds-field__label">Regulator</label><input class="ri-ds-input" value="FCA" readonly /></div>
              <div class="ri-ds-field"><label class="ri-ds-field__label">Priority</label><input class="ri-ds-input" value="High" readonly /></div>
            </div>
          </details>`,
        )}
      </div>
    `;
  }

  render();
  host.addEventListener('click', (event) => {
    const filter = event.target.closest('[data-filter]');
    if (filter) {
      selected = filter.getAttribute('data-filter');
      render();
      return;
    }
    const seg = event.target.closest('[data-seg]');
    if (seg) {
      view = seg.getAttribute('data-seg');
      render();
      return;
    }
    const rem = event.target.closest('[data-remove-filter]');
    if (rem) {
      removable.delete(rem.getAttribute('data-remove-filter'));
      render();
      return;
    }
    if (event.target.closest('[data-clear-filters]')) {
      removable.clear();
      render();
    }
  });
}

function mountTableDemo(host) {
  let sortKey = 'id';
  let sortDir = 1;
  let selected = new Set(['F-1042']);
  let expanded = new Set();
  let page = 1;
  const pageSize = 3;

  function sortedRows() {
    return [...DEMO_ROWS].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      return String(av).localeCompare(String(bv)) * sortDir;
    });
  }

  function render() {
    const rows = sortedRows();
    const total = rows.length;
    const start = (page - 1) * pageSize;
    const slice = rows.slice(start, start + pageSize);
    const pages = Math.max(1, Math.ceil(total / pageSize));

    host.innerHTML = `
      <div class="ri-ds-table-shell">
        <div class="ri-ds-table-toolbar">
          <div class="ri-ds-search ri-ds-search--compact">
            <span class="ri-ds-search__icon">${dsIcons.search}</span>
            <input class="ri-ds-search__input" type="search" placeholder="Filter table (demo)" aria-label="Table search demo" />
          </div>
          <button type="button" class="ri-ds-btn ri-ds-btn--secondary">${dsIcons.filter} Filters</button>
          <button type="button" class="ri-ds-btn ri-ds-btn--primary">New record</button>
        </div>
        <div class="ri-ds-table-wrap">
          <table class="ri-ds-table">
            <thead>
              <tr>
                <th scope="col"><span class="ri-ds-sr-only">Select</span></th>
                <th scope="col"><button type="button" data-sort="id">ID</button></th>
                <th scope="col"><button type="button" data-sort="title">Title</button></th>
                <th scope="col"><button type="button" data-sort="regulator">Regulator</button></th>
                <th scope="col">Status</th>
                <th scope="col">Priority</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${slice
                .map((row) => {
                  const isSel = selected.has(row.id);
                  const isExp = expanded.has(row.id);
                  return `
                    <tr class="${isSel ? 'is-selected' : ''}" data-row="${row.id}">
                      <td><input type="checkbox" ${isSel ? 'checked' : ''} data-select="${row.id}" aria-label="Select ${row.id}" /></td>
                      <td>
                        <button type="button" class="ri-ds-table__expand" data-expand="${row.id}" aria-expanded="${isExp}">${isExp ? dsIcons.chevronDown : dsIcons.chevronRight}</button>
                        ${row.id}
                      </td>
                      <td>${row.title}</td>
                      <td>${row.regulator}</td>
                      <td>${badge(row.status === 'verified' ? 'verified' : row.status, row.status)}</td>
                      <td>${badge(row.priority, row.priority)}</td>
                      <td><button type="button" class="ri-ds-btn ri-ds-btn--tertiary" style="min-height:28px;padding:4px 8px;font-size:12px" data-open-drawer="${row.id}">Open</button></td>
                    </tr>
                    ${
                      isExp
                        ? `<tr class="ri-ds-table__detail"><td colspan="7">${row.detail}</td></tr>`
                        : ''
                    }
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
        <div class="ri-ds-pagination" data-pagination>
          <div class="ri-ds-pagination__meta">Showing ${start + 1}–${Math.min(start + pageSize, total)} of ${total} demonstration records</div>
          <div class="ri-ds-pagination__controls">
            <button type="button" class="ri-ds-page-btn" data-page="prev" ${page <= 1 ? 'disabled' : ''} aria-label="Previous page">${dsIcons.chevronLeft}</button>
            ${Array.from({ length: pages }, (_, i) => i + 1)
              .map(
                (p) =>
                  `<button type="button" class="ri-ds-page-btn ${p === page ? 'is-current' : ''}" data-goto="${p}"${p === page ? ' aria-current="page"' : ''}>${p}</button>`,
              )
              .join('')}
            <button type="button" class="ri-ds-page-btn" data-page="next" ${page >= pages ? 'disabled' : ''} aria-label="Next page">${dsIcons.chevronRight}</button>
            <label class="ri-ds-field__label" style="margin-left:8px">Page size
              <select class="ri-ds-input" style="min-height:32px;padding:4px 8px;width:auto" disabled aria-label="Page size demonstration">
                <option>3</option>
              </select>
            </label>
          </div>
        </div>
      </div>
      <div class="ri-ds-card__meta" style="margin-top:10px">Also includes compact table variant below</div>
      <div class="ri-ds-table-shell" style="margin-top:12px">
        <div class="ri-ds-table-wrap">
          <table class="ri-ds-table ri-ds-table--compact">
            <thead><tr><th>ID</th><th>Title</th><th>Status</th></tr></thead>
            <tbody>
              ${DEMO_ROWS.slice(0, 3)
                .map((r) => `<tr><td>${r.id}</td><td>${r.title}</td><td>${badge('progress', r.status)}</td></tr>`)
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  render();
  host.addEventListener('click', (event) => {
    const sort = event.target.closest('[data-sort]');
    if (sort) {
      const key = sort.getAttribute('data-sort');
      if (sortKey === key) sortDir *= -1;
      else {
        sortKey = key;
        sortDir = 1;
      }
      render();
      return;
    }
    const exp = event.target.closest('[data-expand]');
    if (exp) {
      const id = exp.getAttribute('data-expand');
      if (expanded.has(id)) expanded.delete(id);
      else expanded.add(id);
      render();
      return;
    }
    if (event.target.closest('[data-page="prev"]')) {
      page = Math.max(1, page - 1);
      render();
      return;
    }
    if (event.target.closest('[data-page="next"]')) {
      page += 1;
      render();
      return;
    }
    const goto = event.target.closest('[data-goto]');
    if (goto) {
      page = Number(goto.getAttribute('data-goto'));
      render();
    }
  });
  host.addEventListener('change', (event) => {
    const box = event.target.closest('[data-select]');
    if (!box) return;
    const id = box.getAttribute('data-select');
    if (box.checked) selected.add(id);
    else selected.delete(id);
    render();
  });
}

function mountOverlayDemo(host) {
  host.innerHTML = `
    <div class="ri-ds-btn-row">
      <button type="button" class="ri-ds-btn ri-ds-btn--primary" data-modal="detail">Detail modal</button>
      <button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-modal="confirm">Confirmation</button>
      <button type="button" class="ri-ds-btn ri-ds-btn--danger" data-modal="destructive">Destructive confirm</button>
      <button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-modal="form">Form modal</button>
      <button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-modal="large">Large / document</button>
      <button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-drawer>Right drawer</button>
      <div class="ri-ds-menu" data-menu>
        <button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-menu-toggle>Context menu ${dsIcons.chevronDown}</button>
        <div class="ri-ds-menu__panel" role="menu">
          <button type="button" class="ri-ds-menu__item" role="menuitem">View lineage</button>
          <button type="button" class="ri-ds-menu__item" role="menuitem">Export summary</button>
          <button type="button" class="ri-ds-menu__item" role="menuitem">Assign owner</button>
        </div>
      </div>
      <div class="ri-ds-tooltip-wrap" tabindex="0">
        <button type="button" class="ri-ds-btn ri-ds-btn--icon" aria-describedby="ri-ds-tip">${dsIcons.info}</button>
        <div class="ri-ds-tooltip" id="ri-ds-tip" role="tooltip">Dark premium tooltip</div>
      </div>
    </div>
    <div class="ri-ds-overlay" data-overlay hidden>
      <div class="ri-ds-modal" role="dialog" aria-modal="true" aria-labelledby="ri-ds-modal-title" data-modal-panel>
        <div class="ri-ds-modal__head">
          <h3 class="ri-ds-modal__title" id="ri-ds-modal-title">Modal</h3>
          <button type="button" class="ri-ds-modal__close" data-close-modal aria-label="Close">${dsIcons.x}</button>
        </div>
        <div class="ri-ds-modal__body" data-modal-body></div>
        <div class="ri-ds-modal__actions" data-modal-actions></div>
      </div>
    </div>
    <div class="ri-ds-drawer-root" data-drawer-root hidden>
      <button type="button" class="ri-ds-drawer-root__scrim" data-close-drawer aria-label="Close drawer"></button>
      <aside class="ri-ds-drawer" role="dialog" aria-modal="true" aria-label="Detail drawer">
        <div class="ri-ds-modal__head">
          <h3 class="ri-ds-modal__title">Finding detail</h3>
          <button type="button" class="ri-ds-modal__close" data-close-drawer aria-label="Close">${dsIcons.x}</button>
        </div>
        <p class="ri-ds-field__hint">Demonstration drawer. Existing operational detail workflows are unchanged.</p>
        <p>F-1042 · Client money reconciliation timing</p>
        <div class="ri-ds-badge-row" style="margin:12px 0">${badge('pending', 'Pending review')}${badge('high', 'High')}</div>
        <button type="button" class="ri-ds-btn ri-ds-btn--primary">Continue review</button>
      </aside>
    </div>
  `;

  const overlay = host.querySelector('[data-overlay]');
  const panel = host.querySelector('[data-modal-panel]');
  const title = host.querySelector('#ri-ds-modal-title');
  const body = host.querySelector('[data-modal-body]');
  const actions = host.querySelector('[data-modal-actions]');
  const drawer = host.querySelector('[data-drawer-root]');
  const menu = host.querySelector('[data-menu]');

  function openModal(kind) {
    panel.classList.toggle('ri-ds-modal--lg', kind === 'large');
    const map = {
      detail: {
        title: 'Finding detail',
        body: '<p>Demonstration detail modal with glass surface and Escape-to-close.</p>',
        actions: `<button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-close-modal>Close</button><button type="button" class="ri-ds-btn ri-ds-btn--primary">Open full record</button>`,
      },
      confirm: {
        title: 'Confirm action',
        body: '<p>Apply the selected classification to this demonstration finding?</p>',
        actions: `<button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-close-modal>Cancel</button><button type="button" class="ri-ds-btn ri-ds-btn--primary" data-close-modal>Confirm</button>`,
      },
      destructive: {
        title: 'Reject finding',
        body: '<p>This demonstration confirmation uses destructive styling. Operational rejection rules are unchanged.</p>',
        actions: `<button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-close-modal>Cancel</button><button type="button" class="ri-ds-btn ri-ds-btn--danger" data-close-modal>Reject</button>`,
      },
      form: {
        title: 'Assign owner',
        body: `<div class="ri-ds-field"><label class="ri-ds-field__label">Owner<span class="ri-ds-field__req">*</span></label><input class="ri-ds-input" placeholder="Select reviewer" /></div>
               <div class="ri-ds-field" style="margin-top:10px"><label class="ri-ds-field__label">Note</label><textarea class="ri-ds-textarea" placeholder="Optional note"></textarea></div>`,
        actions: `<button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-close-modal>Cancel</button><button type="button" class="ri-ds-btn ri-ds-btn--primary" data-close-modal>Save</button>`,
      },
      large: {
        title: 'Document preview',
        body: '<p>Large modal for source document preview. Demonstration content only — no fabricated regulatory text.</p><div class="ri-ds-skeleton ri-ds-skeleton--card" style="margin-top:12px"></div>',
        actions: `<button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-close-modal>Close</button>`,
      },
    };
    const cfg = map[kind];
    title.textContent = cfg.title;
    body.innerHTML = cfg.body;
    actions.innerHTML = cfg.actions;
    overlay.hidden = false;
    overlay.classList.add('is-open');
    host.querySelector('[data-close-modal]')?.focus();
  }

  function closeModal() {
    overlay.classList.remove('is-open');
    overlay.hidden = true;
  }

  function openDrawer() {
    drawer.hidden = false;
    drawer.classList.add('is-open');
  }

  function closeDrawer() {
    drawer.classList.remove('is-open');
    drawer.hidden = true;
  }

  host.addEventListener('click', (event) => {
    const modalBtn = event.target.closest('[data-modal]');
    if (modalBtn) {
      openModal(modalBtn.getAttribute('data-modal'));
      return;
    }
    if (event.target.closest('[data-close-modal]') || event.target === overlay) {
      closeModal();
      return;
    }
    if (event.target.closest('[data-drawer]')) {
      openDrawer();
      return;
    }
    if (event.target.closest('[data-close-drawer]')) {
      closeDrawer();
      return;
    }
    if (event.target.closest('[data-menu-toggle]')) {
      menu.classList.toggle('is-open');
      return;
    }
    if (!menu.contains(event.target)) menu.classList.remove('is-open');
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (overlay.classList.contains('is-open')) closeModal();
    if (drawer.classList.contains('is-open')) closeDrawer();
    menu.classList.remove('is-open');
  });
}

function mountFormsDemo(host) {
  host.innerHTML = `
    <div class="ri-ds-form-grid">
      <div class="ri-ds-field">
        <label class="ri-ds-field__label" for="ri-ds-text">Text input<span class="ri-ds-field__req">*</span></label>
        <input id="ri-ds-text" class="ri-ds-input" placeholder="Obligation title" />
        <div class="ri-ds-field__hint">Required field indicator demonstrated</div>
      </div>
      <div class="ri-ds-field">
        <label class="ri-ds-field__label" for="ri-ds-num">Numeric</label>
        <input id="ri-ds-num" class="ri-ds-input" type="number" value="14" />
      </div>
      <div class="ri-ds-field">
        <label class="ri-ds-field__label" for="ri-ds-err">Validation error</label>
        <input id="ri-ds-err" class="ri-ds-input is-invalid" value="incomplete" aria-invalid="true" />
        <div class="ri-ds-field__error">Enter a complete reference code</div>
      </div>
      <div class="ri-ds-field">
        <label class="ri-ds-field__label" for="ri-ds-ok">Success / read-only</label>
        <input id="ri-ds-ok" class="ri-ds-input is-success" value="ORG-001" readonly />
        <div class="ri-ds-field__success">Reference accepted</div>
      </div>
      <div class="ri-ds-field" style="grid-column:1 / -1">
        <label class="ri-ds-field__label" for="ri-ds-area">Text area</label>
        <textarea id="ri-ds-area" class="ri-ds-textarea" placeholder="Assessment rationale"></textarea>
      </div>
      <label class="ri-ds-check"><input type="checkbox" checked /> Include linked evidence</label>
      <label class="ri-ds-radio"><input type="radio" name="ri-ds-radio" checked /> Regulatory verification</label>
      <label class="ri-ds-radio"><input type="radio" name="ri-ds-radio" /> UAT verification</label>
      <label class="ri-ds-check" style="gap:12px">
        Notify assignees
        <span class="ri-ds-switch">
          <input type="checkbox" checked aria-label="Notify assignees" />
          <span class="ri-ds-switch__track"></span>
        </span>
      </label>
      <div class="ri-ds-field">
        <label class="ri-ds-field__label" for="ri-ds-disabled">Disabled</label>
        <input id="ri-ds-disabled" class="ri-ds-input" value="Not editable" disabled />
      </div>
    </div>
  `;
}

function buildShell() {
  const root = document.getElementById('ri-ds-root');
  root.innerHTML = `
    <div class="ri-ds-showcase">
      <div class="ri-ds-showcase__banner">Local design showcase · demonstration content · not operational · Market Intelligence excluded</div>
      <div class="ri-ds-showcase__layout">
        <nav class="ri-ds-showcase__nav" aria-label="Component categories">
          <h1>FORGENIQ</h1>
          <p class="ri-ds-showcase__sub">RI premium UI · Phase A</p>
          ${SECTIONS.map(([id, label]) => `<a href="#${id}" data-nav="${id}">${label}</a>`).join('')}
        </nav>
        <main class="ri-ds-showcase__main">
          <section class="ri-ds-section" id="ds-001">
            <h2 class="ri-ds-section__title">DS-001 — Premium search bars</h2>
            <p class="ri-ds-section__desc">Dark glass search with gold focus, clear control, loading, suggestions, and compact/full variants.</p>
            <div data-mount="search"></div>
          </section>

          <section class="ri-ds-section" id="ds-002">
            <h2 class="ri-ds-section__title">DS-002 — Premium selection controls</h2>
            <p class="ri-ds-section__desc">Custom dark glass dropdowns with keyboard support — not native white browser menus.</p>
            <div class="ri-ds-demo-grid ri-ds-demo-grid--2">
              <div class="ri-ds-card"><div class="ri-ds-card__label">Single-select</div><div data-mount="select-single"></div></div>
              <div class="ri-ds-card"><div class="ri-ds-card__label">Searchable</div><div data-mount="select-search"></div></div>
              <div class="ri-ds-card"><div class="ri-ds-card__label">Organisation</div><div data-mount="select-org"></div></div>
              <div class="ri-ds-card"><div class="ri-ds-card__label">Regulator / Jurisdiction / Status / Page size</div>
                <div class="ri-ds-btn-row" style="flex-direction:column;align-items:stretch;gap:12px">
                  <div data-mount="select-reg"></div>
                  <div data-mount="select-jur"></div>
                  <div data-mount="select-status"></div>
                  <div data-mount="select-pagesize"></div>
                </div>
              </div>
            </div>
          </section>

          <section class="ri-ds-section" id="ds-003">
            <h2 class="ri-ds-section__title">DS-003 — Multi-select controls</h2>
            <p class="ri-ds-section__desc">Searchable multi-select with chips, remove, clear all, and select all.</p>
            <div class="ri-ds-card"><div class="ri-ds-card__label">Searchable multi-select</div><div data-mount="select-multi"></div><div class="ri-ds-card__meta" data-multi-meta></div></div>
          </section>

          <section class="ri-ds-section" id="ds-004">
            <h2 class="ri-ds-section__title">DS-004 — Filters & segmented controls</h2>
            <p class="ri-ds-section__desc">Reuses approved gold persistent selected styling. Selected state reflects application state.</p>
            <div data-mount="filters"></div>
          </section>

          <section class="ri-ds-section" id="ds-005">
            <h2 class="ri-ds-section__title">DS-005 — Date controls</h2>
            <p class="ri-ds-section__desc">Premium dark calendar with today, clear, disabled dates, and range selection.</p>
            <div class="ri-ds-demo-grid ri-ds-demo-grid--2">
              <div class="ri-ds-card"><div class="ri-ds-card__label">Single date</div><div data-mount="date-single"></div><div class="ri-ds-card__meta" data-date-single-meta></div></div>
              <div class="ri-ds-card"><div class="ri-ds-card__label">Date range</div><div data-mount="date-range"></div><div class="ri-ds-card__meta" data-date-range-meta></div></div>
            </div>
          </section>

          <section class="ri-ds-section" id="ds-006">
            <h2 class="ri-ds-section__title">DS-006 — Buttons</h2>
            <p class="ri-ds-section__desc">Primary, secondary, tertiary, destructive, icon-only, split, loading, and disabled.</p>
            <div class="ri-ds-card">
              <div class="ri-ds-btn-row">
                <button type="button" class="ri-ds-btn ri-ds-btn--primary">Primary action</button>
                <button type="button" class="ri-ds-btn ri-ds-btn--secondary">Secondary</button>
                <button type="button" class="ri-ds-btn ri-ds-btn--tertiary">Tertiary</button>
                <button type="button" class="ri-ds-btn ri-ds-btn--danger">Destructive</button>
                <button type="button" class="ri-ds-btn ri-ds-btn--icon" aria-label="Add">${dsIcons.plus}</button>
                <span class="ri-ds-btn-group">
                  <button type="button" class="ri-ds-btn ri-ds-btn--secondary">Split action</button>
                  <button type="button" class="ri-ds-btn ri-ds-btn--secondary" aria-label="More">${dsIcons.chevronDown}</button>
                </span>
                <button type="button" class="ri-ds-btn ri-ds-btn--primary is-loading" data-loading-btn>
                  <span class="ri-ds-spinner" aria-hidden="true"></span>
                  <span class="ri-ds-btn__label">Saving…</span>
                </button>
                <button type="button" class="ri-ds-btn ri-ds-btn--secondary" disabled>Disabled</button>
              </div>
            </div>
          </section>

          <section class="ri-ds-section" id="ds-007">
            <h2 class="ri-ds-section__title">DS-007 — Data tables & registers</h2>
            <p class="ri-ds-section__desc">Sortable columns, selection, expandable rows, status badges, toolbar, and compact density.</p>
            <div data-mount="table"></div>
          </section>

          <section class="ri-ds-section" id="ds-008">
            <h2 class="ri-ds-section__title">DS-008 — Pagination</h2>
            <p class="ri-ds-section__desc">Integrated with the table demo above: previous/next, page numbers, current highlight, range text, disabled states.</p>
          </section>

          <section class="ri-ds-section" id="ds-009">
            <h2 class="ri-ds-section__title">DS-009 — Forms & inputs</h2>
            <p class="ri-ds-section__desc">Text, numeric, textarea, checkbox, radio, toggle, validation, success, disabled, and read-only.</p>
            <div class="ri-ds-card" data-mount="forms"></div>
          </section>

          <section class="ri-ds-section" id="ds-010">
            <h2 class="ri-ds-section__title">DS-010 — Status & priority</h2>
            <p class="ri-ds-section__desc">Semantic colours with text labels — colour is not the only cue.</p>
            <div class="ri-ds-card">
              <div class="ri-ds-badge-row">
                ${badge('draft', 'Draft')}
                ${badge('open', 'Open')}
                ${badge('progress', 'In progress')}
                ${badge('pending', 'Pending review')}
                ${badge('approved', 'Approved')}
                ${badge('verified', 'Verified')}
                ${badge('rejected', 'Rejected')}
                ${badge('overdue', 'Overdue')}
                ${badge('closed', 'Closed')}
                ${badge('high', 'High priority')}
                ${badge('med', 'Medium priority')}
                ${badge('low', 'Low priority')}
              </div>
            </div>
          </section>

          <section class="ri-ds-section" id="ds-011">
            <h2 class="ri-ds-section__title">DS-011 — Tabs & navigation</h2>
            <p class="ri-ds-section__desc">Persistent active states for horizontal/vertical tabs, breadcrumbs, and contextual menus.</p>
            <div class="ri-ds-card">
              <nav class="ri-ds-breadcrumbs" aria-label="Breadcrumb">
                <a href="#ds-011">Regulatory Intelligence</a>
                <span class="ri-ds-breadcrumbs__sep">/</span>
                <a href="#ds-011">Findings & Triage</a>
                <span class="ri-ds-breadcrumbs__sep">/</span>
                <span aria-current="page">AI Findings</span>
              </nav>
              <div class="ri-ds-tabs" role="tablist" data-tabs="h">
                <button type="button" class="ri-ds-tabs__btn is-active" role="tab" aria-selected="true" data-tab="overview">Overview</button>
                <button type="button" class="ri-ds-tabs__btn" role="tab" aria-selected="false" data-tab="evidence">Evidence</button>
                <button type="button" class="ri-ds-tabs__btn" role="tab" aria-selected="false" data-tab="history">History</button>
              </div>
              <div data-tab-panel style="color:var(--ri-ds-muted);font-size:13px;margin-bottom:16px">Overview panel — demonstration only.</div>
              <div style="display:flex;gap:12px;align-items:flex-start">
                <div class="ri-ds-tabs ri-ds-tabs--vertical" role="tablist" aria-label="Section navigation" data-tabs="v">
                  <button type="button" class="ri-ds-tabs__btn is-active" role="tab" aria-selected="true">Summary</button>
                  <button type="button" class="ri-ds-tabs__btn" role="tab" aria-selected="false">Classification</button>
                  <button type="button" class="ri-ds-tabs__btn" role="tab" aria-selected="false">Approvals</button>
                </div>
                <div style="flex:1;color:var(--ri-ds-muted);font-size:13px">Vertical section navigation with gold active indicator.</div>
              </div>
            </div>
          </section>

          <section class="ri-ds-section" id="ds-012">
            <h2 class="ri-ds-section__title">DS-012 — Modals & confirmations</h2>
            <p class="ri-ds-section__desc">Centred glass modals with focusable close controls and Escape behaviour.</p>
            <div class="ri-ds-card" data-mount="overlays"></div>
          </section>

          <section class="ri-ds-section" id="ds-013">
            <h2 class="ri-ds-section__title">DS-013 — Drawers & floating panels</h2>
            <p class="ri-ds-section__desc">Right-hand drawer, context menu, and tooltip are interactive in the modal/button row above. Overlays use elevated z-index to avoid clipping.</p>
          </section>

          <section class="ri-ds-section" id="ds-014">
            <h2 class="ri-ds-section__title">DS-014 — Loading states</h2>
            <p class="ri-ds-section__desc">Skeletons and spinners — no fabricated operational values while loading.</p>
            <div class="ri-ds-demo-grid ri-ds-demo-grid--3">
              ${card('Table skeleton', `<div class="ri-ds-skeleton ri-ds-skeleton--line" style="width:40%"></div><div class="ri-ds-skeleton ri-ds-skeleton--line"></div><div class="ri-ds-skeleton ri-ds-skeleton--line" style="width:70%"></div><div class="ri-ds-skeleton ri-ds-skeleton--line" style="width:55%"></div>`)}
              ${card('Card skeleton', `<div class="ri-ds-skeleton ri-ds-skeleton--card"></div>`)}
              ${card(
                'Indicators',
                `<div class="ri-ds-loading-row"><span class="ri-ds-spinner"></span> Loading indicator</div>
                 <div class="ri-ds-loading-row" style="margin-top:10px">${dsIcons.refresh} Data refresh in progress</div>
                 <div class="ri-ds-loading-row" style="margin-top:10px">Connection pending…</div>`,
              )}
            </div>
          </section>

          <section class="ri-ds-section" id="ds-015">
            <h2 class="ri-ds-section__title">DS-015 — Empty, unavailable & error</h2>
            <p class="ri-ds-section__desc">Professional copy without unnecessary technical detail.</p>
            <div class="ri-ds-demo-grid ri-ds-demo-grid--2">
              ${card('No records', `<div class="ri-ds-empty"><div class="ri-ds-empty__title">No records</div><p class="ri-ds-empty__hint">There are no items in this register yet.</p></div>`)}
              ${card('No search results', `<div class="ri-ds-empty"><div class="ri-ds-empty__title">No matching results</div><p class="ri-ds-empty__hint">Try adjusting search terms or clearing filters.</p><button type="button" class="ri-ds-btn ri-ds-btn--secondary">Clear filters</button></div>`)}
              ${card('Unavailable', `<div class="ri-ds-empty"><div class="ri-ds-empty__title">Regulatory data unavailable</div><p class="ri-ds-empty__hint">This organisation’s data cannot be displayed right now.</p></div>`)}
              ${card(
                'Permission / connection / retry',
                `<div class="ri-ds-empty ri-ds-empty--error">
                  <div class="ri-ds-empty__title">Permission denied</div>
                  <p class="ri-ds-empty__hint">You do not have access to this area.</p>
                </div>
                <div class="ri-ds-empty ri-ds-empty--error" style="margin-top:12px">
                  <div class="ri-ds-empty__title">Connection failure</div>
                  <p class="ri-ds-empty__hint">FORGENIQ could not reach the service. Your records are unchanged.</p>
                  <button type="button" class="ri-ds-btn ri-ds-btn--primary">${dsIcons.refresh} Retry</button>
                </div>`,
              )}
            </div>
          </section>

          <section class="ri-ds-section" id="ds-016">
            <h2 class="ri-ds-section__title">DS-016 — Premium hyperlinks &amp; record titles</h2>
            <p class="ri-ds-section__desc">Soft white titles without permanent underlines; gold hover and focus. Inline paragraph links keep a restrained gold underline for discoverability. Demonstration destinations only.</p>
            <div class="ri-ds-demo-grid ri-ds-demo-grid--2">
              ${card(
                'Publication & record titles',
                `<div class="ri-ds-link-list">
                  <div class="ri-ds-link-row">
                    <a class="ri-ds-link ri-ds-link--title" href="#ds-016">FG26/4 — Fair value assessment expectations for consumer finance</a>
                    <span class="ri-ds-link-meta">Publication · FCA · Demonstration title</span>
                  </div>
                  <div class="ri-ds-link-row">
                    <a class="ri-ds-link ri-ds-link--title" href="#ds-016">OB-8841 — Client money reconciliation timing</a>
                    <span class="ri-ds-link-meta">Obligation reference · Internal record</span>
                  </div>
                  <div class="ri-ds-link-row">
                    <a class="ri-ds-link ri-ds-link--title" href="#ds-016">RC-210 — Third-party concentration risk</a>
                    <span class="ri-ds-link-meta">Risk reference · Linked control CT-044</span>
                  </div>
                </div>`,
              )}
              ${card(
                'Timeline & notifications',
                `<div class="ri-ds-link-list">
                  <div class="ri-ds-link-row">
                    <a class="ri-ds-link ri-ds-link--compact" href="#ds-016">PRA Dear CEO letter added to Regulatory Feed</a>
                    <span class="ri-ds-link-meta">Activity timeline · 2 hours ago</span>
                  </div>
                  <div class="ri-ds-link-row">
                    <a class="ri-ds-link ri-ds-link--compact" href="#ds-016">AI Finding F-1042 awaits first review</a>
                    <span class="ri-ds-link-meta">Notification · Needs attention</span>
                  </div>
                  <div class="ri-ds-link-row">
                    <a class="ri-ds-link ri-ds-link--compact" href="#ds-016">Impact assessment IA-119 moved to maker review</a>
                    <span class="ri-ds-link-meta">Workflow notification · Demonstration</span>
                  </div>
                </div>`,
              )}
              ${card(
                'Evidence, citations & controls',
                `<div class="ri-ds-link-list">
                  <div class="ri-ds-link-row">
                    <a class="ri-ds-link ri-ds-link--title" href="#ds-016">Board MI attestation pack — Q3 evidence</a>
                    <span class="ri-ds-link-meta">Document / evidence link</span>
                  </div>
                  <div class="ri-ds-link-row">
                    <a class="ri-ds-link ri-ds-link-cite" href="#ds-016">SYSC 8.1.5R</a>
                    <span class="ri-ds-link-meta">Regulatory citation</span>
                  </div>
                  <div class="ri-ds-link-row">
                    <a class="ri-ds-link ri-ds-link--compact" href="#ds-016">CT-044 — Outsourcing oversight control</a>
                    <span class="ri-ds-link-meta">Control reference</span>
                  </div>
                </div>`,
              )}
              ${card(
                'Internal vs external navigation',
                `<div class="ri-ds-link-list">
                  <div class="ri-ds-link-row">
                    <a class="ri-ds-link ri-ds-link--nav" href="#ds-007">Open Findings register</a>
                    <span class="ri-ds-link-meta">Internal navigation</span>
                  </div>
                  <div class="ri-ds-link-row">
                    <a class="ri-ds-link ri-ds-link--external" href="https://www.fca.org.uk/" target="_blank" rel="noopener noreferrer">
                      FCA Handbook source
                      <span class="ri-ds-sr-only">(opens in a new tab)</span>
                      ${dsIcons.externalLink}
                    </a>
                    <span class="ri-ds-link-meta">External source · SVG indicator</span>
                  </div>
                  <div class="ri-ds-link-row">
                    <a class="ri-ds-link ri-ds-link--external" href="https://www.bankofengland.co.uk/prudential-regulation" target="_blank" rel="noopener noreferrer">
                      PRA publications library
                      <span class="ri-ds-sr-only">(opens in a new tab)</span>
                      ${dsIcons.externalLink}
                    </a>
                    <span class="ri-ds-link-meta">External source · SVG indicator</span>
                  </div>
                </div>`,
              )}
              ${card(
                'Inline paragraph links',
                `<p class="ri-ds-prose">Review the linked obligation
                  <a class="ri-ds-link ri-ds-link--inline" href="#ds-016">OB-8841</a>
                  against the cited rule
                  <a class="ri-ds-link ri-ds-link--inline" href="#ds-016">SYSC 8.1.5R</a>
                  before completing maker-checker review.</p>
                  <p class="ri-ds-prose">Supporting evidence is available in the
                  <a class="ri-ds-link ri-ds-link--inline" href="#ds-016">Q3 attestation pack</a>.
                  Inline links keep a restrained gold underline so they remain identifiable in body copy.</p>`,
                'Standalone titles above use no permanent underline',
              )}
              ${card(
                'States',
                `<div class="ri-ds-link-list">
                  <div class="ri-ds-link-row">
                    <a class="ri-ds-link ri-ds-link--title" href="#ds-016">Default record title</a>
                    <span class="ri-ds-link-meta">Soft white · no underline</span>
                  </div>
                  <div class="ri-ds-link-row">
                    <a class="ri-ds-link ri-ds-link--title" href="#ds-016" style="color:var(--ri-ds-gold)">Hover / active preview</a>
                    <span class="ri-ds-link-meta">Approved gold accent</span>
                  </div>
                  <div class="ri-ds-link-row">
                    <a class="ri-ds-link ri-ds-link--title" href="#ds-016" style="color:var(--ri-ds-gold);box-shadow:0 0 0 2px rgba(245,196,81,.45)">Keyboard focus preview</a>
                    <span class="ri-ds-link-meta">Subtle gold focus ring</span>
                  </div>
                </div>`,
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  `;
}

export function mountShowcase() {
  buildShell();

  mountSearchDemo(document.querySelector('[data-mount="search"]'));
  mountFilterDemo(document.querySelector('[data-mount="filters"]'));
  mountTableDemo(document.querySelector('[data-mount="table"]'));
  mountFormsDemo(document.querySelector('[data-mount="forms"]'));
  mountOverlayDemo(document.querySelector('[data-mount="overlays"]'));

  mountSelect(document.querySelector('[data-mount="select-single"]'), {
    id: 'status-single',
    placeholder: 'Select status',
    options: [
      { value: 'open', label: 'Open' },
      { value: 'pending', label: 'Pending review' },
      { value: 'approved', label: 'Approved' },
    ],
    value: 'pending',
  });

  mountSelect(document.querySelector('[data-mount="select-search"]'), {
    id: 'reg-search',
    searchable: true,
    placeholder: 'Search regulators…',
    options: [
      { value: 'fca', label: 'Financial Conduct Authority' },
      { value: 'pra', label: 'Prudential Regulation Authority' },
      { value: 'boi', label: 'Bank of England' },
      { value: 'ico', label: 'Information Commissioner’s Office' },
      { value: 'tpr', label: 'The Pensions Regulator' },
    ],
  });

  mountSelect(document.querySelector('[data-mount="select-org"]'), {
    id: 'org',
    label: 'Organisation',
    options: [
      { value: 'alpha', label: 'Alpha Capital LLP' },
      { value: 'beta', label: 'Beta Markets Ltd' },
      { value: 'gamma', label: 'Gamma Custody Services' },
    ],
    value: 'alpha',
  });

  mountSelect(document.querySelector('[data-mount="select-reg"]'), {
    id: 'regulator',
    label: 'Regulator',
    options: [
      { value: 'fca', label: 'FCA' },
      { value: 'pra', label: 'PRA' },
    ],
    value: 'fca',
  });

  mountSelect(document.querySelector('[data-mount="select-jur"]'), {
    id: 'jurisdiction',
    label: 'Jurisdiction',
    options: [
      { value: 'uk', label: 'United Kingdom' },
      { value: 'eu', label: 'European Union' },
      { value: 'us', label: 'United States' },
    ],
    value: 'uk',
  });

  mountSelect(document.querySelector('[data-mount="select-status"]'), {
    id: 'workflow-status',
    label: 'Status',
    options: [
      { value: 'draft', label: 'Draft' },
      { value: 'in_review', label: 'In review' },
      { value: 'approved', label: 'Approved' },
    ],
  });

  mountSelect(document.querySelector('[data-mount="select-pagesize"]'), {
    id: 'page-size',
    label: 'Page size',
    options: [
      { value: '10', label: '10 / page' },
      { value: '25', label: '25 / page' },
      { value: '50', label: '50 / page' },
    ],
    value: '25',
  });

  const multiMeta = document.querySelector('[data-multi-meta]');
  mountSelect(document.querySelector('[data-mount="select-multi"]'), {
    id: 'themes',
    multiple: true,
    searchable: true,
    selectAll: true,
    placeholder: 'Select themes…',
    value: ['conduct', 'ops'],
    options: [
      { value: 'conduct', label: 'Conduct' },
      { value: 'ops', label: 'Operational resilience' },
      { value: 'prudential', label: 'Prudential' },
      { value: 'financial-crime', label: 'Financial crime' },
      { value: 'governance', label: 'Governance' },
    ],
    onChange: (value) => {
      multiMeta.textContent = `Selected count: ${value.length}`;
    },
  });
  multiMeta.textContent = 'Selected count: 2';

  const singleMeta = document.querySelector('[data-date-single-meta]');
  mountDatePicker(document.querySelector('[data-mount="date-single"]'), {
    id: 'single-date',
    mode: 'single',
    disabledDates: ['2026-12-25'],
    onChange: (value) => {
      singleMeta.textContent = value ? `Selected: ${value}` : 'No date selected';
    },
  });

  const rangeMeta = document.querySelector('[data-date-range-meta]');
  mountDatePicker(document.querySelector('[data-mount="date-range"]'), {
    id: 'range-date',
    mode: 'range',
    onChange: (value) => {
      rangeMeta.textContent =
        value.from || value.to ? `Range: ${value.from || '…'} → ${value.to || '…'}` : 'No range selected';
    },
  });

  document.querySelectorAll('[data-tabs]').forEach((list) => {
    list.addEventListener('click', (event) => {
      const btn = event.target.closest('[role="tab"]');
      if (!btn) return;
      list.querySelectorAll('[role="tab"]').forEach((t) => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');
      const panel = document.querySelector('[data-tab-panel]');
      if (panel && list.getAttribute('data-tabs') === 'h') {
        panel.textContent = `${btn.textContent} panel — demonstration only.`;
      }
    });
  });

  const navLinks = [...document.querySelectorAll('.ri-ds-showcase__nav a')];
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${visible.target.id}`));
    },
    { rootMargin: '-20% 0px -60% 0px', threshold: [0.2, 0.6] },
  );
  SECTIONS.forEach(([id]) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });
}
