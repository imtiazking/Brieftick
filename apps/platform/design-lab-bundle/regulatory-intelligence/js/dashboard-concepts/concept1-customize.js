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
import { navRailToggleChevrons } from '../nav-icons.js';

let draftLayout = null;
let snapshotLayout = null;
let snapshotCarousel = null;
let editing = false;

const CAROUSEL_PREFIX = 'forgeniq-c1-carousel-';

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
  const lib = document.querySelector('[data-c1-widget-lib]');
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

function paintWorkspace() {
  const root = conceptRoot();
  if (!root) return;
  const m = buildDashboardExplorationModel();
  const layout = activeLayout();
  const host = root.querySelector('[data-c1-customize-root]');
  if (!host) return;
  const workspaceHost = host.querySelector('[data-c1-workspace-host]');
  if (workspaceHost) {
    workspaceHost.innerHTML = renderConcept1Workspace(m, layout, { editing });
  }
  const libHost = host.querySelector('[data-c1-lib-host]');
  if (libHost) {
    libHost.innerHTML = editing ? renderLibrary(layout) : '';
    libHost.hidden = !editing;
  }
  const bar = root.querySelector('[data-c1-edit-bar]');
  if (bar) bar.hidden = !editing;
  if (editing) applyLibraryWidth(readWidgetLibraryCollapsed());
  else document.documentElement.dataset.c1WidgetLib = '';
}

function enterEditMode() {
  snapshotCarousel = readAllCarouselPrefs();
  snapshotLayout = JSON.parse(JSON.stringify(readConcept1LayoutPrefs() || defaultConcept1Layout()));
  draftLayout = JSON.parse(JSON.stringify(snapshotLayout));
  editing = true;
  setEditDataset(true);
  paintWorkspace();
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
  paintWorkspace();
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
    if (ev.target.matches('[data-c1-lib-search]')) paintWorkspace();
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
  document.addEventListener('dragover', (ev) => {
    const activeRoot = conceptRoot();
    if (!editing || !activeRoot?.contains(ev.target) || !ev.target.closest('[data-c1-grid]')) return;
    ev.preventDefault();
    activeRoot.querySelector('[data-c1-grid]')?.classList.add('ri-dash-c1-grid--drop-target');
  });
  document.addEventListener('dragleave', (ev) => {
    const activeRoot = conceptRoot();
    if (!activeRoot) return;
    if (!ev.relatedTarget || !activeRoot.contains(ev.relatedTarget)) {
      activeRoot.querySelector('[data-c1-grid]')?.classList.remove('ri-dash-c1-grid--drop-target');
    }
  });
  document.addEventListener('drop', (ev) => {
    const activeRoot = conceptRoot();
    if (!activeRoot?.contains(ev.target) || !ev.target.closest('[data-c1-grid]')) return;
    ev.preventDefault();
    activeRoot.querySelector('[data-c1-grid]')?.classList.remove('ri-dash-c1-grid--drop-target');
    const key = ev.dataTransfer.getData('text/c1-widget-key');
    const from = ev.dataTransfer.getData('text/c1-layout-id');
    if (key) addWidget(key);
    else if (from && dragId && from !== dragId) swapItems(from, dragId);
    dragId = null;
  });
}

function initCustomize() {
  const root = conceptRoot();
  if (!root) return;
  bindChrome();
  if (!root.querySelector('[data-c1-grid]') || editing) paintWorkspace();
}

let obsStarted = false;

function startCustomizeObserver() {
  if (obsStarted) return;
  obsStarted = true;
  const main = document.getElementById('ri-main');
  if (!main) return;
  const run = () => {
    if (document.querySelector('[data-dash-concept="1"]')) initCustomize();
  };
  run();
  const obs = new MutationObserver(() => requestAnimationFrame(run));
  obs.observe(main, { childList: true, subtree: true });
  window.addEventListener('hashchange', () => {
    requestAnimationFrame(run);
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startCustomizeObserver);
  else startCustomizeObserver();
}