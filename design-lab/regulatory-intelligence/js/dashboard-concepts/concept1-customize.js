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
import {
  compactLayoutItems,
  findFreeSlot,
  gridCellFromPointer,
  moveLayoutItem,
  removeAndCompact,
  reorderLayoutItem,
} from './concept1-layout-engine.js';
import { mountConcept1CustomizeChrome } from './concept1-customize-chrome.js';

const LIB_PORTAL_ID = 'c1-widget-lib-portal';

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

function ensureLibPortal() {
  let portal = document.getElementById(LIB_PORTAL_ID);
  if (!portal) {
    portal = document.createElement('div');
    portal.id = LIB_PORTAL_ID;
    portal.setAttribute('data-c1-lib-portal', '');
    document.body.appendChild(portal);
  }
  return portal;
}

function syncLibPortalTop() {
  const portal = document.getElementById(LIB_PORTAL_ID);
  const chrome = document.querySelector('.ri-chrome');
  if (!portal || !chrome) return;
  portal.style.top = `${chrome.getBoundingClientRect().bottom}px`;
}

function teardownLibPortal() {
  const portal = document.getElementById(LIB_PORTAL_ID);
  if (!portal) return;
  portal.innerHTML = '';
  portal.hidden = true;
  document.documentElement.dataset.c1WidgetLib = '';
}

function applyLibraryWidth(collapsed) {
  document.documentElement.dataset.c1WidgetLib = collapsed ? 'collapsed' : 'expanded';
  writeWidgetLibraryCollapsed(collapsed);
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

function renderLibraryCategories(layout) {
  const search = (document.querySelector('[data-c1-lib-search]')?.value || '').trim().toLowerCase();
  const onDashboard = new Set(layout.items.map((it) => it.widgetKey));
  const panelOnce = uniquePanelKeys(layout);

  return WIDGET_CATEGORIES.map((cat) => {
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
}

function renderLibrary(layout) {
  const collapsed = readWidgetLibraryCollapsed();
  const cats = renderLibraryCategories(layout);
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
      <footer class="ri-dash-c1-widget-lib__edit-actions" data-c1-lib-actions>
        <button type="button" class="ri-btn ri-btn--ghost" data-c1-edit-reset>Reset to default</button>
        <button type="button" class="ri-btn ri-btn--ghost" data-c1-edit-cancel>Cancel</button>
        <button type="button" class="ri-btn ri-btn--primary" data-c1-edit-done>Done</button>
      </footer>
    </div>
  </aside>`;
}

function paintLibraryPanel() {
  if (!editing) {
    teardownLibPortal();
    return;
  }
  const layout = activeLayout();
  const portal = ensureLibPortal();
  portal.hidden = false;
  syncLibPortalTop();
  const scroll = portal.querySelector('aside[data-c1-widget-lib] .ri-dash-c1-widget-lib__scroll');
  if (scroll) {
    const catsHtml = renderLibraryCategories(layout);
    if (scroll.innerHTML !== catsHtml) scroll.innerHTML = catsHtml;
  } else {
    portal.innerHTML = renderLibrary(layout);
  }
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
  if (editing) paintLibraryPanel();
  else teardownLibPortal();
  if (workspaceRepainted) initConcept1Carousels();
  if (editing) persistEditDraft();
}

function exitEditModePaint() {
  paintWorkspace({ force: true });
}

function enterEditMode() {
  snapshotCarousel = readAllCarouselPrefs();
  const base = normalizeDraft(readConcept1LayoutPrefs() || defaultConcept1Layout());
  snapshotLayout = JSON.parse(JSON.stringify(base));
  draftLayout = JSON.parse(JSON.stringify(base));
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

function normalizeDraft(layout) {
  const copy = JSON.parse(JSON.stringify(layout));
  copy.items = compactLayoutItems(copy.items || []);
  return copy;
}

function resetDraftToDefault() {
  draftLayout = normalizeDraft(defaultConcept1Layout());
  paintWorkspace();
}

function addWidget(widgetKey, atCell = null) {
  if (!editing || !draftLayout) return;
  if (!canAddWidget(draftLayout, widgetKey)) return;
  const slot = atCell
    ? { row: atCell.row, col: atCell.col, colSpan: 4, rowSpan: 1 }
    : findFreeSlot(draftLayout.items);
  const items = [
    ...draftLayout.items,
    {
      id: newWidgetInstanceId(),
      widgetKey,
      ...slot,
    },
  ];
  draftLayout.items = compactLayoutItems(items);
  paintWorkspace();
}

function removeWidget(layoutId) {
  if (!draftLayout) return;
  draftLayout.items = removeAndCompact(draftLayout.items, layoutId);
  paintWorkspace();
}

function moveWidget(layoutId, col, row) {
  if (!draftLayout) return;
  draftLayout.items = moveLayoutItem(draftLayout.items, layoutId, col, row);
  paintWorkspace();
}

function reorderWidget(layoutId, targetId) {
  if (!draftLayout) return;
  draftLayout.items = reorderLayoutItem(draftLayout.items, layoutId, targetId);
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
    const onConcept1 = Boolean(activeRoot);
  if (ev.target.closest('[data-c1-customize-open]')) {
      if (!onConcept1 || editing) return;
      enterEditMode();
      return;
    }
    const inLib = ev.target.closest(`#${LIB_PORTAL_ID}`) || ev.target.closest('aside[data-c1-widget-lib]');
    const inConcept = activeRoot?.contains(ev.target);
    if (!inLib && !inConcept) return;
    if (ev.target.closest('[data-c1-edit-done]')) exitEditMode(false);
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
      draftLayout.items = compactLayoutItems(draftLayout.items);
      paintWorkspace();
    } else if (ev.target.closest('[data-c1-resize-row]')) {
      const itemEl = ev.target.closest('[data-c1-layout-id]');
      const id = itemEl?.getAttribute('data-c1-layout-id');
      const it = draftLayout?.items.find((x) => x.id === id);
      if (!it) return;
      const next = Math.min(3, Math.max(1, (it.rowSpan || 1) + 1));
      it.rowSpan = next > 2 ? 1 : next;
      draftLayout.items = compactLayoutItems(draftLayout.items);
      paintWorkspace();
    }
  });
  document.addEventListener('input', (ev) => {
    if (!ev.target.matches('[data-c1-lib-search]')) return;
    paintLibraryPanel();
  });
  document.addEventListener('dragstart', (ev) => {
    if (!editing) return;
    const libDrag = ev.target.closest('[data-c1-lib-drag]');
    if (libDrag && libDrag.getAttribute('draggable') === 'true') {
      const key = libDrag.getAttribute('data-c1-lib-drag');
      ev.dataTransfer.setData('text/c1-widget-key', key);
      ev.dataTransfer.effectAllowed = 'copy';
      return;
    }
    const activeRoot = conceptRoot();
    const handle = ev.target.closest('[data-c1-drag-handle]');
    if (!handle || !activeRoot?.contains(ev.target)) return;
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
      const grid = activeRoot.querySelector('[data-c1-grid]');
      const cell = gridCellFromPointer(grid, ev.clientX, ev.clientY);
      if (key) addWidget(key, cell);
      else if (sourceId && targetId && targetId !== sourceId) reorderWidget(sourceId, targetId);
      else if (sourceId && !targetId) moveWidget(sourceId, cell.col, cell.row);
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
  if (!editing && !shouldRestore) return;
  const grid = conceptRoot()?.querySelector('[data-c1-grid]');
  const editChromePresent =
    grid?.classList.contains('ri-dash-c1-grid--edit') && Boolean(document.querySelector('aside[data-c1-widget-lib]'));
  if (editing && draftLayout && editChromePresent) return;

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
  try {
    mountConcept1CustomizeChrome();
  } catch {
    /* header chrome is non-blocking */
  }
  restoreEditSessionIfNeeded();
  if (!root.querySelector('[data-c1-grid]')) paintWorkspace();
}

let obsStarted = false;
let observedMain = null;
let mainObs = null;

function runCustomize() {
  if (document.querySelector('[data-dash-concept="1"]')) initCustomize();
}

/** `renderChrome()` replaces `#ri-main`, so the observer must follow the live element. */
function attachMainObserver() {
  const main = document.getElementById('ri-main');
  if (!main) return false;
  if (main === observedMain) return true;
  mainObs?.disconnect();
  observedMain = main;
  mainObs = new MutationObserver(() => requestAnimationFrame(runCustomize));
  mainObs.observe(main, { childList: true, subtree: true });
  runCustomize();
  return true;
}

function startCustomizeObserver() {
  if (obsStarted) return;
  obsStarted = true;
  window.addEventListener('hashchange', () => requestAnimationFrame(runCustomize));
  const afterShell = () => {
    attachMainObserver();
    requestAnimationFrame(runCustomize);
  };
  document.addEventListener('ri-chrome-rendered', afterShell);
  document.addEventListener('ri-shell-rendered', afterShell);
  if (attachMainObserver()) return;

  const bootHost = document.getElementById('ri-app') || document.body;
  if (!bootHost) return;
  const bootObs = new MutationObserver(() => {
    if (!attachMainObserver()) return;
    bootObs.disconnect();
  });
  bootObs.observe(bootHost, { childList: true, subtree: true });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startCustomizeObserver);
  else startCustomizeObserver();
}