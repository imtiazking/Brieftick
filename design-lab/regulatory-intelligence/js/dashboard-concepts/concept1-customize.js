/**
 * Concept 1 dashboard customise mode — library, drag/drop, resize, preferences.
 */
import { esc } from './data.js';
import { buildDashboardExplorationModel } from './data.js';
import {
  defaultConcept1Layout,
  WIDGET_CATEGORIES,
  catalogWidgetByKey,
  catalogIcon,
  uniquePanelKeys,
} from './concept1-widget-catalog.js';
import {
  readConcept1LayoutPrefs,
  writeConcept1LayoutPrefs,
  readWidgetLibraryCollapsed,
  writeWidgetLibraryCollapsed,
} from './concept1-layout-prefs.js';
import { renderConcept1Workspace, newWidgetInstanceId } from './concept1-workspace.js';
import { initConcept1Carousels } from './concept1-carousel.js';
import { navRailToggleChevrons } from '../nav-icons.js';

let draftLayout = null;
let snapshotLayout = null;
let snapshotCarousel = null;
let editing = false;

const CAROUSEL_PREFIX = 'forgeniq-c1-carousel-';
const EDIT_SESSION_KEY = 'forgeniq-c1-edit-session-v1';
const EDIT_DRAFT_KEY = 'forgeniq-c1-edit-draft-v1';

function readAllCarouselPrefs() {
  const snap = {};
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k?.startsWith(CAROUSEL_PREFIX)) snap[k] = localStorage.getItem(k);
    }
  } catch {
    /* private mode */
  }
  return snap;
}

function writeCarouselPrefs(snap) {
  try {
    Object.entries(snap).forEach(([k, v]) => {
      if (v == null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    });
  } catch {
    /* ignore */
  }
}

function activeLayout() {
  return draftLayout || readConcept1LayoutPrefs() || defaultConcept1Layout();
}

function persistEditDraft() {
  if (!editing || !draftLayout) return;
  try {
    sessionStorage.setItem(EDIT_DRAFT_KEY, JSON.stringify(draftLayout));
  } catch {
    /* private mode */
  }
}

function readEditDraft() {
  try {
    const raw = sessionStorage.getItem(EDIT_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.items?.length) return null;
    return parsed;
  } catch {
    return null;
  }
}

function clearEditSession() {
  try {
    sessionStorage.removeItem(EDIT_SESSION_KEY);
    sessionStorage.removeItem(EDIT_DRAFT_KEY);
  } catch {
    /* private mode */
  }
}

function conceptRoot() {
  return document.querySelector('[data-dash-concept="1"]');
}

function collides(items, row, col, colSpan, rowSpan, ignoreId) {
  return items.some((it) => {
    if (ignoreId && it.id === ignoreId) return false;
    const aLeft = col;
    const aRight = col + colSpan - 1;
    const aTop = row;
    const aBottom = row + rowSpan - 1;
    const bLeft = it.col;
    const bRight = it.col + (it.colSpan || 4) - 1;
    const bTop = it.row;
    const bBottom = it.row + (it.rowSpan || 1) - 1;
    return aLeft <= bRight && aRight >= bLeft && aTop <= bBottom && aBottom >= bTop;
  });
}

function findFreeSlot(items, colSpan = 4) {
  for (let row = 1; row < 24; row += 1) {
    for (const col of [1, 5, 9]) {
      if (col + colSpan - 1 <= 12 && !collides(items, row, col, colSpan, 1)) {
        return { row, col, colSpan, rowSpan: 1 };
      }
    }
  }
  const lastRow = Math.max(0, ...items.map((it) => it.row)) + 1;
  return { row: lastRow, col: 1, colSpan, rowSpan: 1 };
}

function layoutHasWidget(layout, widgetKey) {
  return layout.items.some((it) => it.widgetKey === widgetKey);
}

function canAddWidget(layout, widgetKey) {
  const cat = catalogWidgetByKey(widgetKey);
  if (!cat) return false;
  if (cat.kind === 'panel') return !layoutHasWidget(layout, widgetKey);
  if (cat.slideId) return !layout.items.some((it) => it.widgetKey === widgetKey);
  return !layoutHasWidget(layout, widgetKey);
}

function setEditDataset(on) {
  document.documentElement.dataset.c1DashboardEdit = on ? '1' : '';
  const root = conceptRoot();
  root?.classList.toggle('ri-dash-c1--editing', on);
}

function applyLibraryWidth(collapsed) {
  document.documentElement.dataset.c1WidgetLib = collapsed ? 'collapsed' : 'expanded';
  writeWidgetLibraryCollapsed(collapsed);
  document.documentElement.classList.remove('ri-dash-c1-widget-lib--collapsed');
  const lib = document.querySelector('aside[data-c1-widget-lib]');
  lib?.classList.toggle('ri-dash-c1-widget-lib--collapsed', collapsed);
  const toggle = lib?.querySelector('[data-c1-lib-toggle]');
  if (toggle) {
    const iconHost = toggle.querySelector('[data-c1-lib-toggle-icons]');
    if (iconHost) iconHost.innerHTML = navRailToggleChevrons(!collapsed);
    toggle.setAttribute('aria-label', collapsed ? 'Expand Widget Library' : 'Collapse Widget Library');
    toggle.setAttribute('title', collapsed ? 'Expand Widget Library' : 'Collapse Widget Library');
    toggle.setAttribute('aria-pressed', collapsed ? 'true' : 'false');
  }
}

function renderLibrary(layout) {
  const collapsed = readWidgetLibraryCollapsed();
  const search = (document.querySelector('[data-c1-lib-search]')?.value || '').trim().toLowerCase();
  const onDashboard = new Set(layout.items.map((it) => it.widgetKey));
  const panelOnce = uniquePanelKeys(layout);

  const cats = WIDGET_CATEGORIES.map((cat) => {
    const widgets = cat.widgets.filter((w) => {
      if (search && !w.label.toLowerCase().includes(search) && !w.desc.toLowerCase().includes(search)) return false;
      return true;
    });
    if (!widgets.length) return '';
    const rows = widgets
      .map((w) => {
        const present = onDashboard.has(w.key) || (w.kind === 'panel' && panelOnce.has(w.key));
        const disabled = present || !canAddWidget(layout, w.key);
        return `<li class="ri-dash-c1-lib__widget${present ? ' ri-dash-c1-lib__widget--on' : ''}" data-c1-lib-widget="${esc(w.key)}" title="${esc(w.label)}">
          <span class="ri-dash-c1-lib__widget-icon" title="${esc(w.label)}" data-c1-lib-drag="${esc(w.key)}" draggable="${disabled ? 'false' : 'true'}">${catalogIcon(w)}</span>
          <span class="ri-dash-c1-lib__widget-copy">
            <span class="ri-dash-c1-lib__widget-name">${esc(w.label)}</span>
            <span class="ri-dash-c1-lib__widget-desc">${esc(w.desc)}</span>
          </span>
          <button type="button" class="ri-dash-c1-lib__add" data-c1-add-widget="${esc(w.key)}" ${disabled ? 'disabled' : ''} aria-label="Add ${esc(w.label)}">+</button>
          <span class="ri-dash-c1-lib__drag" data-c1-lib-drag="${esc(w.key)}" draggable="${disabled ? 'false' : 'true'}" aria-hidden="true">⠿</span>
        </li>`;
      })
      .join('');
    return `<details class="ri-dash-c1-lib__cat" open>
      <summary class="ri-dash-c1-lib__cat-label">${esc(cat.label)}</summary>
      <ul class="ri-dash-c1-lib__list">${rows}</ul>
    </details>`;
  }).join('');

  return `<aside class="ri-dash-c1-widget-lib${collapsed ? ' ri-dash-c1-widget-lib--collapsed' : ''}" data-c1-widget-lib role="complementary" aria-label="Widget Library">
    <button type="button" class="ri-dash-c1-widget-lib__rail-toggle" data-c1-lib-toggle aria-pressed="${collapsed ? 'true' : 'false'}">
      <span data-c1-lib-toggle-icons aria-hidden="true">${navRailToggleChevrons(!collapsed)}</span>
    </button>
    <div class="ri-dash-c1-widget-lib__inner">
      <header class="ri-dash-c1-widget-lib__head">
        <h2 class="ri-dash-c1-serif">Widget Library</h2>
      </header>
      <label class="ri-dash-c1-widget-lib__search-wrap">
        <span class="ri-visually-hidden">Search widgets</span>
        <input type="search" class="ri-dash-c1-widget-lib__search" data-c1-lib-search placeholder="Search widgets" autocomplete="off" />
      </label>
      <div class="ri-dash-c1-widget-lib__scroll">${cats}</div>
    </div>
  </aside>`;
}

function paintLibraryPanel() {
  const root = conceptRoot();
  if (!root || !editing) return;
  const layout = activeLayout();
  const host = root.querySelector('[data-c1-customize-root]');
  const libHost = host?.querySelector('[data-c1-lib-host]');
  if (!libHost) return;
  const libraryHtml = renderLibrary(layout);
  if (libHost.innerHTML !== libraryHtml) {
    libHost.innerHTML = libraryHtml;
  }
  libHost.hidden = false;
  applyLibraryWidth(readWidgetLibraryCollapsed());
}

function paintWorkspace({ force = false } = {}) {
  const root = conceptRoot();
  if (!root) return;
  const m = buildDashboardExplorationModel();
  const layout = activeLayout();
  const host = root.querySelector('[data-c1-customize-root]');
  if (!host) return;
  let workspaceRepainted = false;
  const workspaceHost = host.querySelector('[data-c1-workspace-host]');
  if (workspaceHost) {
    const workspaceHtml = renderConcept1Workspace(m, layout, { editing });
    if (force || workspaceHost.innerHTML !== workspaceHtml) {
      workspaceHost.innerHTML = workspaceHtml;
      workspaceRepainted = true;
    }
  }
  const libHost = host.querySelector('[data-c1-lib-host]');
  if (libHost) {
    const libraryHtml = editing ? renderLibrary(layout) : '';
    if (libHost.innerHTML !== libraryHtml) {
      libHost.innerHTML = libraryHtml;
    }
    libHost.hidden = !editing;
  }
  const bar = root.querySelector('[data-c1-edit-bar]');
  if (bar) bar.hidden = !editing;
  if (editing) applyLibraryWidth(readWidgetLibraryCollapsed());
  else document.documentElement.dataset.c1WidgetLib = '';
  if (workspaceRepainted) initConcept1Carousels();
  if (editing) persistEditDraft();
}

function exitEditModePaint() {
  paintWorkspace({ force: true });
}

function enterEditMode() {
  snapshotCarousel = readAllCarouselPrefs();
  snapshotLayout = JSON.parse(JSON.stringify(readConcept1LayoutPrefs() || defaultConcept1Layout()));
  draftLayout = JSON.parse(JSON.stringify(snapshotLayout));
  editing = true;
  setEditDataset(true);
  try {
    sessionStorage.setItem(EDIT_SESSION_KEY, '1');
  } catch {
    /* private mode */
  }
  persistEditDraft();
  paintWorkspace({ force: true });
}

function exitEditMode(discard) {
  editing = false;
  setEditDataset(false);
  if (discard) {
    if (snapshotCarousel) writeCarouselPrefs(snapshotCarousel);
  } else if (draftLayout) {
    writeConcept1LayoutPrefs(draftLayout);
  }
  draftLayout = null;
  snapshotLayout = null;
  snapshotCarousel = null;
  clearEditSession();
  exitEditModePaint();
}

function resetDraftToDefault() {
  draftLayout = JSON.parse(JSON.stringify(defaultConcept1Layout()));
  paintWorkspace();
}

function addWidget(widgetKey) {
  if (!editing || !draftLayout) return;
  if (!canAddWidget(draftLayout, widgetKey)) return;
  const slot = findFreeSlot(draftLayout.items);
  draftLayout.items.push({
    id: newWidgetInstanceId(),
    widgetKey,
    ...slot,
  });
  paintWorkspace();
}

function removeWidget(layoutId) {
  if (!draftLayout) return;
  draftLayout.items = draftLayout.items.filter((it) => it.id !== layoutId);
  paintWorkspace();
}

function swapItems(aId, bId) {
  if (!draftLayout) return;
  const a = draftLayout.items.find((it) => it.id === aId);
  const b = draftLayout.items.find((it) => it.id === bId);
  if (!a || !b) return;
  const aPos = { col: a.col, row: a.row, colSpan: a.colSpan, rowSpan: a.rowSpan };
  Object.assign(a, { col: b.col, row: b.row, colSpan: b.colSpan, rowSpan: b.rowSpan });
  Object.assign(b, aPos);
  paintWorkspace();
}

let dragId = null;

let chromeDocumentBound = false;

function bindChrome() {
  const root = conceptRoot();
  if (!root) return;
  root.dataset.c1CustomizeReady = '1';
  if (chromeDocumentBound) return;
  chromeDocumentBound = true;
  document.addEventListener('click', (ev) => {
    const activeRoot = conceptRoot();
    if (!activeRoot || !activeRoot.contains(ev.target)) return;
    if (ev.target.closest('[data-c1-customize-open]')) enterEditMode();
    else if (ev.target.closest('[data-c1-edit-done]')) exitEditMode(false);
    else if (ev.target.closest('[data-c1-edit-cancel]')) exitEditMode(true);
    else if (ev.target.closest('[data-c1-edit-reset]')) resetDraftToDefault();
    else if (ev.target.closest('[data-c1-lib-toggle]')) {
      const collapsed = document.documentElement.dataset.c1WidgetLib === 'collapsed';
      applyLibraryWidth(!collapsed);
    } else if (ev.target.closest('[data-c1-add-widget]')) {
      const key = ev.target.closest('[data-c1-add-widget]')?.getAttribute('data-c1-add-widget');
      if (key && !ev.target.closest('[data-c1-add-widget]')?.disabled) addWidget(key);
    } else if (ev.target.closest('[data-c1-remove-widget]')) {
      removeWidget(ev.target.closest('[data-c1-layout-id]')?.getAttribute('data-c1-layout-id'));
    } else if (ev.target.closest('[data-c1-resize-widget]')) {
      const itemEl = ev.target.closest('[data-c1-layout-id]');
      const id = itemEl?.getAttribute('data-c1-layout-id');
      const it = draftLayout?.items.find((x) => x.id === id);
      if (!it) return;
      const seq = [3, 4, 6, 8, 12];
      const idx = seq.indexOf(it.colSpan || 4);
      it.colSpan = seq[(idx + 1) % seq.length];
      if (it.col + it.colSpan - 1 > 12) it.col = Math.max(1, 12 - it.colSpan + 1);
      paintWorkspace();
    } else if (ev.target.closest('[data-c1-resize-row]')) {
      const itemEl = ev.target.closest('[data-c1-layout-id]');
      const id = itemEl?.getAttribute('data-c1-layout-id');
      const it = draftLayout?.items.find((x) => x.id === id);
      if (!it) return;
      const next = Math.min(3, Math.max(1, (it.rowSpan || 1) + 1));
      it.rowSpan = next > 2 ? 1 : next;
      paintWorkspace();
    }
  });
  document.addEventListener('input', (ev) => {
    const activeRoot = conceptRoot();
    if (!activeRoot?.contains(ev.target)) return;
    if (ev.target.matches('[data-c1-lib-search]')) paintLibraryPanel();
  });
  document.addEventListener('dragstart', (ev) => {
    const activeRoot = conceptRoot();
    if (!activeRoot?.contains(ev.target)) return;
    if (!editing) return;
    const libDrag = ev.target.closest('[data-c1-lib-drag]');
    if (libDrag && libDrag.getAttribute('draggable') === 'true') {
      const key = libDrag.getAttribute('data-c1-lib-drag');
      ev.dataTransfer.setData('text/c1-widget-key', key);
      ev.dataTransfer.effectAllowed = 'copy';
      return;
    }
    const handle = ev.target.closest('[data-c1-drag-handle]');
    if (!handle) return;
    const item = handle.closest('[data-c1-layout-id]');
    const id = item?.getAttribute('data-c1-layout-id');
    if (!id) return;
    dragId = id;
    ev.dataTransfer.setData('text/c1-layout-id', id);
    ev.dataTransfer.effectAllowed = 'move';
    item.classList.add('ri-dash-c1-grid__item--dragging');
  });
  document.addEventListener('dragend', (ev) => {
    ev.target.closest('[data-c1-layout-id]')?.classList.remove('ri-dash-c1-grid__item--dragging');
  });
  const dragPath = (ev) => (typeof ev.composedPath === 'function' ? ev.composedPath() : [ev.target]);
  const domEl = (el) => el && typeof el === 'object' && el.nodeType === 1;

  document.addEventListener(
    'dragover',
    (ev) => {
      const activeRoot = conceptRoot();
      if (!editing || !activeRoot) return;
      const path = dragPath(ev);
      const overConcept = path.some((el) => el === activeRoot || (el instanceof Node && activeRoot.contains(el)));
      if (!overConcept) return;
      const overGrid =
        path.some((el) => domEl(el) && el.hasAttribute('data-c1-grid')) || ev.target?.closest?.('[data-c1-grid]');
      if (!overGrid) return;
      ev.preventDefault();
      if (ev.dataTransfer) {
        ev.dataTransfer.dropEffect = ev.dataTransfer.types.includes('text/c1-layout-id') ? 'move' : 'copy';
      }
      activeRoot.querySelector('[data-c1-grid]')?.classList.add('ri-dash-c1-grid--drop-target');
    },
    true,
  );
  document.addEventListener('dragleave', (ev) => {
    const activeRoot = conceptRoot();
    if (!activeRoot) return;
    if (!ev.relatedTarget || !activeRoot.contains(ev.relatedTarget)) {
      activeRoot.querySelector('[data-c1-grid]')?.classList.remove('ri-dash-c1-grid--drop-target');
    }
  });
  document.addEventListener(
    'drop',
    (ev) => {
      const activeRoot = conceptRoot();
      if (!activeRoot || !editing) return;
      const path = dragPath(ev);
      const overConcept = path.some((el) => el === activeRoot || (el instanceof Node && activeRoot.contains(el)));
      const overGrid =
        path.some((el) => domEl(el) && el.hasAttribute('data-c1-grid')) || ev.target?.closest?.('[data-c1-grid]');
      if (!overConcept || !overGrid) return;
      ev.preventDefault();
      activeRoot.querySelector('[data-c1-grid]')?.classList.remove('ri-dash-c1-grid--drop-target');
      const key = ev.dataTransfer?.getData('text/c1-widget-key');
      const layoutEl = path.find((el) => domEl(el) && el.hasAttribute('data-c1-layout-id'));
      const targetId =
        layoutEl?.getAttribute('data-c1-layout-id') ||
        ev.target?.closest?.('[data-c1-layout-id]')?.getAttribute('data-c1-layout-id');
      const sourceId = dragId || ev.dataTransfer?.getData('text/c1-layout-id');
      if (key) addWidget(key);
      else if (sourceId && targetId && sourceId !== targetId) swapItems(sourceId, targetId);
      dragId = null;
    },
    true,
  );
}

function restoreEditSessionIfNeeded() {
  let shouldRestore = false;
  try {
    shouldRestore = sessionStorage.getItem(EDIT_SESSION_KEY) === '1';
  } catch {
    shouldRestore = false;
  }
  const root = conceptRoot();
  const missingEditChrome =
    (editing || shouldRestore) && root && !root.querySelector('aside[data-c1-widget-lib]');
  if (!shouldRestore && !missingEditChrome) return;

  if (!editing) {
    const restoredDraft = readEditDraft();
    snapshotLayout = JSON.parse(JSON.stringify(readConcept1LayoutPrefs() || defaultConcept1Layout()));
    draftLayout = restoredDraft || JSON.parse(JSON.stringify(snapshotLayout));
    editing = true;
  } else if (!draftLayout) {
    const restoredDraft = readEditDraft();
    const base = snapshotLayout || readConcept1LayoutPrefs() || defaultConcept1Layout();
    snapshotLayout = snapshotLayout || JSON.parse(JSON.stringify(base));
    draftLayout = restoredDraft || JSON.parse(JSON.stringify(base));
  }
  setEditDataset(true);
  paintWorkspace({ force: true });
}

function initCustomize() {
  const root = conceptRoot();
  if (!root) return;
  bindChrome();
  restoreEditSessionIfNeeded();
  if (!root.querySelector('[data-c1-grid]')) paintWorkspace();
}

let obsStarted = false;

function startCustomizeObserver() {
  if (obsStarted) return;

  const attach = (main) => {
    if (obsStarted) return;
    obsStarted = true;
    const run = () => {
      if (document.querySelector('[data-dash-concept="1"]')) initCustomize();
    };
    run();
    const obs = new MutationObserver(() => requestAnimationFrame(run));
    obs.observe(main, { childList: true, subtree: true });
    window.addEventListener('hashchange', () => {
      requestAnimationFrame(run);
    });
  };

  const main = document.getElementById('ri-main');
  if (main) {
    attach(main);
    return;
  }

  const bootHost = document.getElementById('ri-app') || document.body;
  if (!bootHost) return;
  const bootObs = new MutationObserver(() => {
    const readyMain = document.getElementById('ri-main');
    if (!readyMain) return;
    bootObs.disconnect();
    attach(readyMain);
  });
  bootObs.observe(bootHost, { childList: true, subtree: true });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startCustomizeObserver);
  else startCustomizeObserver();
}