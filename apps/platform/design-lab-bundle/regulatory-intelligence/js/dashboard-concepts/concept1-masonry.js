/**
 * Concept 1 workspace — content-height masonry (12-column skyline packing).
 *
 * Each widget keeps its column and width; vertical position comes from the rendered
 * heights of the widgets above it in the columns it spans, so short widgets never
 * wait for a taller neighbour in another column.
 */
export const MASONRY_COLS = 12;
const GHOST_ID = '__c1-ghost';
const GHOST_HEIGHT = 200;

function clampSpan(span) {
  return Math.min(MASONRY_COLS, Math.max(3, Number(span) || 4));
}

function clampCol(col, span) {
  return Math.min(MASONRY_COLS - span + 1, Math.max(1, Number(col) || 1));
}

/** Lowest-skyline start column for a widget of `span` columns (leftmost on ties). */
export function lowestColumn(sky, span) {
  let best = 1;
  let bestY = Infinity;
  for (let c = 1; c <= MASONRY_COLS - span + 1; c += 1) {
    let y = 0;
    for (let k = c; k < c + span; k += 1) y = Math.max(y, sky[k - 1]);
    if (y < bestY - 0.5) {
      bestY = y;
      best = c;
    }
  }
  return best;
}

/**
 * Pack in order. Items: { id, col, span, height, auto }. `auto` items take the lowest skyline.
 * Returns { positions: Map<id, { col, span, top, height }>, height }.
 */
export function packMasonry(items, gap = 14) {
  const sky = new Array(MASONRY_COLS).fill(0);
  const positions = new Map();
  for (const it of items) {
    const span = clampSpan(it.span);
    const col = it.auto ? lowestColumn(sky, span) : clampCol(it.col, span);
    let top = 0;
    for (let k = col; k < col + span; k += 1) top = Math.max(top, sky[k - 1]);
    const height = Math.max(0, it.height || 0);
    for (let k = col; k < col + span; k += 1) sky[k - 1] = top + height + gap;
    positions.set(it.id, { col, span, top, height });
  }
  const used = Math.max(0, ...sky);
  return { positions, height: used > 0 ? used - gap : 0 };
}

const grids = new WeakMap();
let activeGrid = null;

function gridItems(grid) {
  return [...grid.children].filter((el) => el.hasAttribute('data-c1-layout-id'));
}

function gridGap(grid) {
  const cs = getComputedStyle(grid);
  return parseFloat(cs.columnGap) || parseFloat(cs.gap) || 14;
}

function geometry(grid) {
  const width = grid.clientWidth;
  const gap = gridGap(grid);
  const colW = (width - gap * (MASONRY_COLS - 1)) / MASONRY_COLS;
  return { width, gap, colW };
}

function setStyle(el, prop, value) {
  if (el.style[prop] !== value) el.style[prop] = value;
}

function ghostEl(grid, create) {
  let g = grid.querySelector(':scope > .ri-dash-c1-grid__ghost');
  if (!g && create) {
    g = document.createElement('div');
    g.className = 'ri-dash-c1-grid__ghost';
    g.setAttribute('aria-hidden', 'true');
    grid.appendChild(g);
  }
  return g;
}

/**
 * Measure and position every widget. `preview` = { order: [ids], cols: { id: col }, ghost: { span, col } }.
 * Writes styles only when values change, so repeated calls with unchanged inputs are no-ops.
 */
export function layoutConcept1Grid(grid, preview = null) {
  const s = grids.get(grid);
  if (!s || !grid.isConnected) return null;
  const { width, gap, colW } = geometry(grid);
  if (width <= 0) return null;
  const els = gridItems(grid);
  const byId = new Map(els.map((el) => [el.getAttribute('data-c1-layout-id'), el]));
  const widthFor = (span) => `${Math.round((span * colW + (span - 1) * gap) * 100) / 100}px`;

  for (const el of els) setStyle(el, 'width', widthFor(clampSpan(el.getAttribute('data-c1-span'))));
  const heights = new Map(els.map((el) => [el.getAttribute('data-c1-layout-id'), el.offsetHeight]));
  s.heights = heights;

  const baseOrder = els.map((el) => el.getAttribute('data-c1-layout-id'));
  const order = preview?.order || baseOrder;
  const items = [];
  for (const id of order) {
    if (id === GHOST_ID) {
      items.push({ id, col: preview.ghost.col, span: preview.ghost.span, height: GHOST_HEIGHT });
      continue;
    }
    const el = byId.get(id);
    if (!el) continue;
    const col = preview?.cols?.[id] ?? Number(el.getAttribute('data-c1-col'));
    items.push({ id, col, span: el.getAttribute('data-c1-span'), height: heights.get(id) });
  }
  const { positions, height } = packMasonry(items, gap);
  const left = (col) => `${Math.round((col - 1) * (colW + gap) * 100) / 100}px`;

  for (const [id, p] of positions) {
    if (id === GHOST_ID) continue;
    const el = byId.get(id);
    setStyle(el, 'left', left(p.col));
    setStyle(el, 'top', `${p.top}px`);
  }
  const ghost = ghostEl(grid, positions.has(GHOST_ID));
  if (ghost) {
    const p = positions.get(GHOST_ID);
    if (p) {
      ghost.hidden = false;
      setStyle(ghost, 'left', left(p.col));
      setStyle(ghost, 'top', `${p.top}px`);
      setStyle(ghost, 'width', widthFor(p.span));
      setStyle(ghost, 'height', `${GHOST_HEIGHT}px`);
    } else {
      ghost.hidden = true;
    }
  }
  setStyle(grid, 'height', `${height}px`);
  s.positions = positions;
  s.width = width;
  return positions;
}

function schedule(grid) {
  const s = grids.get(grid);
  if (!s || s.raf) return;
  s.raf = requestAnimationFrame(() => {
    s.raf = 0;
    if (!grid.isConnected) return;
    const widthChanged = grid.clientWidth !== s.width;
    const heightChanged = gridItems(grid).some(
      (el) => s.heights.get(el.getAttribute('data-c1-layout-id')) !== el.offsetHeight,
    );
    if (widthChanged || heightChanged) layoutConcept1Grid(grid, s.preview);
  });
}

/** Re-pack masonry after in-widget layout changes (e.g. calendar day detail repaints). */
export function requestConcept1MasonryRelayout(fromEl) {
  const grid = fromEl?.closest?.('[data-c1-grid]');
  if (!grid || !grids.has(grid)) return;
  layoutConcept1Grid(grid, grids.get(grid)?.preview ?? null);
}

/** Idempotent: one ResizeObserver per live grid; positions synchronously on first mount. */
export function mountConcept1Masonry(grid) {
  if (!grid) return;
  if (activeGrid && activeGrid !== grid) {
    grids.get(activeGrid)?.ro?.disconnect();
    grids.delete(activeGrid);
  }
  activeGrid = grid;
  if (grids.has(grid)) return;
  const s = { ro: null, heights: new Map(), positions: new Map(), width: -1, raf: 0, preview: null };
  grids.set(grid, s);
  grid.classList.add('ri-dash-c1-grid--masonry');
  layoutConcept1Grid(grid);
  if (typeof ResizeObserver === 'function') {
    s.ro = new ResizeObserver(() => schedule(grid));
    s.ro.observe(grid);
    for (const el of gridItems(grid)) s.ro.observe(el);
  }
}

/**
 * Where a dragged widget (or a new one of `span`) would land: start column under the pointer,
 * inserted after the last widget above the pointer in the columns it would occupy.
 */
export function concept1DropTarget(grid, clientX, clientY, { dragId = null, span = 4 } = {}) {
  const s = grids.get(grid);
  if (!s) return null;
  const { gap, colW } = geometry(grid);
  const rect = grid.getBoundingClientRect();
  const sp = clampSpan(span);
  const pitch = colW + gap;
  const startX = clientX - rect.left - (sp * colW + (sp - 1) * gap) / 2;
  const col = clampCol(Math.round(startX / pitch) + 1, sp);
  const y = clientY - rect.top;

  const others = gridItems(grid)
    .map((el) => el.getAttribute('data-c1-layout-id'))
    .filter((id) => id !== dragId);
  const base = packMasonry(
    others.map((id) => {
      const el = grid.querySelector(`:scope > [data-c1-layout-id="${CSS.escape(id)}"]`);
      return { id, col: Number(el?.getAttribute('data-c1-col')), span: el?.getAttribute('data-c1-span'), height: s.heights.get(id) || 0 };
    }),
    gap,
  ).positions;
  let index = 0;
  others.forEach((id, i) => {
    const p = base.get(id);
    if (!p) return;
    const overlaps = p.col <= col + sp - 1 && p.col + p.span - 1 >= col;
    if (overlaps && p.top + p.height / 2 < y) index = i + 1;
  });
  return { col, index, others };
}

/** Live drag preview without re-rendering widgets. */
export function previewConcept1Drop(grid, target, { dragId = null, span = 4 } = {}) {
  const s = grids.get(grid);
  if (!s || !target) return;
  const order = [...target.others];
  const id = dragId || GHOST_ID;
  order.splice(target.index, 0, id);
  s.preview = dragId
    ? { order, cols: { [dragId]: target.col } }
    : { order, cols: {}, ghost: { col: target.col, span: clampSpan(span) } };
  layoutConcept1Grid(grid, s.preview);
}

export function clearConcept1Preview(grid) {
  const s = grids.get(grid);
  if (!s || !s.preview) return;
  s.preview = null;
  ghostEl(grid, false)?.remove();
  layoutConcept1Grid(grid);
}

/** Lowest-skyline column for a new widget, from current rendered heights. */
export function concept1AutoColumn(grid, span = 4) {
  const s = grids.get(grid);
  const sp = clampSpan(span);
  if (!s) return 1;
  const sky = new Array(MASONRY_COLS).fill(0);
  for (const p of s.positions.values()) {
    for (let k = p.col; k < p.col + p.span; k += 1) sky[k - 1] = Math.max(sky[k - 1], p.top + p.height);
  }
  return lowestColumn(sky, sp);
}
