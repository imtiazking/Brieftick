/**
 * Concept 1 workspace layout model (v3).
 *
 * Each item keeps its start column (`col`), width (`colSpan`) and minimum height (`rowSpan`).
 * `row` is the item's position in the packing order; vertical placement is resolved from
 * rendered heights by `concept1-masonry.js`. v1/v2 layouts migrate by reading order.
 */
export const LAYOUT_ENGINE_VERSION = 3;

export function clampSpan(colSpan, rowSpan) {
  return {
    colSpan: Math.min(12, Math.max(3, colSpan || 4)),
    rowSpan: Math.min(3, Math.max(1, rowSpan || 1)),
  };
}

function clampCol(col, colSpan) {
  return Math.min(12 - colSpan + 1, Math.max(1, Number(col) || 1));
}

function readingOrder(items) {
  return [...items].sort((a, b) => a.row - b.row || a.col - b.col || String(a.id).localeCompare(String(b.id)));
}

/** Renumber `row` as 1..n in the given order, clamping spans and columns. */
function sequence(order) {
  return order.map((it, i) => {
    const spans = clampSpan(it.colSpan, it.rowSpan);
    return { ...it, ...spans, col: clampCol(it.col, spans.colSpan), row: i + 1 };
  });
}

/** Normalise to packing order (removed widgets leave no hole: masonry closes it on render). */
export function compactLayoutItems(items) {
  if (!items?.length) return [];
  return sequence(readingOrder(items));
}

/** Insert or move `id` to column `col` at `index` among the other items. */
export function placeLayoutItem(items, id, col, index) {
  const order = readingOrder(items.map((it) => ({ ...it })));
  const from = order.findIndex((x) => x.id === id);
  if (from < 0) return sequence(order);
  const [moving] = order.splice(from, 1);
  moving.col = col;
  const at = Math.max(0, Math.min(order.length, Number.isFinite(index) ? index : order.length));
  order.splice(at, 0, moving);
  return sequence(order);
}

export function insertLayoutItem(items, item, index) {
  const order = readingOrder(items.map((it) => ({ ...it })));
  const at = Math.max(0, Math.min(order.length, Number.isFinite(index) ? index : order.length));
  order.splice(at, 0, { ...item });
  return sequence(order);
}

export function removeAndCompact(items, id) {
  return compactLayoutItems(items.filter((it) => it.id !== id));
}

export function normalizeConcept1Layout(layout) {
  if (!layout?.items?.length) return layout;
  const version = layout.version || 1;
  return { ...layout, version: Math.max(version, LAYOUT_ENGINE_VERSION), items: compactLayoutItems(layout.items) };
}
