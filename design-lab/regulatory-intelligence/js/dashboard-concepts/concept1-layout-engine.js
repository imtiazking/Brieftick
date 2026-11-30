/**
 * Concept 1 workspace grid — compaction, collision, placement (v2 layout).
 */
export const LAYOUT_ENGINE_VERSION = 2;

export function collides(items, row, col, colSpan, rowSpan, ignoreId) {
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

export function clampSpan(colSpan, rowSpan) {
  return {
    colSpan: Math.min(12, Math.max(3, colSpan || 4)),
    rowSpan: Math.min(3, Math.max(1, rowSpan || 1)),
  };
}

function readingOrder(items) {
  return [...items].sort((a, b) => a.row - b.row || a.col - b.col || String(a.id).localeCompare(String(b.id)));
}

/** Pack items upward into the earliest valid slots (masonry-style compaction). */
export function compactLayoutItems(items) {
  if (!items?.length) return [];
  return packLayoutItems(readingOrder(items));
}

/** First-fit pack in the given order, so earlier items claim earlier slots. */
export function packLayoutItems(order) {
  if (!order?.length) return [];
  const placed = [];
  for (const item of order) {
    const { colSpan, rowSpan } = clampSpan(item.colSpan, item.rowSpan);
    let slot = null;
    outer: for (let row = 1; row <= 64; row += 1) {
      for (let col = 1; col <= 12 - colSpan + 1; col += 1) {
        if (!collides(placed, row, col, colSpan, rowSpan)) {
          slot = { row, col, colSpan, rowSpan };
          break outer;
        }
      }
    }
    if (!slot) {
      const lastRow = Math.max(1, ...placed.map((it) => it.row + (it.rowSpan || 1) - 1)) + 1;
      slot = { row: lastRow, col: 1, colSpan, rowSpan };
    }
    placed.push({ ...item, ...slot });
  }
  return placed;
}

export function findFreeSlot(items, colSpan = 4, rowSpan = 1) {
  const { colSpan: cs, rowSpan: rs } = clampSpan(colSpan, rowSpan);
  for (let row = 1; row < 64; row += 1) {
    for (let col = 1; col <= 12 - cs + 1; col += 1) {
      if (!collides(items, row, col, cs, rs)) return { row, col, colSpan: cs, rowSpan: rs };
    }
  }
  const lastRow = Math.max(0, ...items.map((it) => it.row + (it.rowSpan || 1) - 1)) + 1;
  return { row: lastRow, col: 1, colSpan: cs, rowSpan: rs };
}

export function gridCellFromPointer(gridEl, clientX, clientY) {
  if (!gridEl) return { col: 1, row: 1 };
  const rect = gridEl.getBoundingClientRect();
  const style = getComputedStyle(gridEl);
  const gap = parseFloat(style.columnGap || style.gap) || 14;
  const colWidth = (rect.width - gap * 11) / 12;
  const relX = Math.max(0, clientX - rect.left);
  const col = Math.min(12, Math.max(1, Math.floor(relX / (colWidth + gap)) + 1));
  const rowGap = parseFloat(style.rowGap || style.gap) || 14;
  const tracks = String(style.gridTemplateRows || '')
    .split(/\s+/)
    .map((v) => parseFloat(v))
    .filter((v) => Number.isFinite(v) && v > 0);
  const relY = Math.max(0, clientY - rect.top);
  let row = 1;
  if (tracks.length) {
    let edge = 0;
    row = tracks.length + 1;
    for (let i = 0; i < tracks.length; i += 1) {
      edge += tracks[i] + rowGap;
      if (relY < edge) {
        row = i + 1;
        break;
      }
    }
  } else {
    row = Math.max(1, Math.floor(relY / (200 + rowGap)) + 1);
  }
  return { col, row };
}

/** Drop onto a free cell: insert at that cell's reading-order position, then pack. */
export function moveLayoutItem(items, id, col, row) {
  const list = readingOrder(items.map((it) => ({ ...it })));
  const from = list.findIndex((x) => x.id === id);
  if (from < 0) return packLayoutItems(list);
  const [moving] = list.splice(from, 1);
  let to = list.findIndex((it) => it.row > row || (it.row === row && it.col >= col));
  if (to < 0) to = list.length;
  list.splice(to, 0, moving);
  return packLayoutItems(list);
}

/** Drop onto another widget: take its place in reading order (sortable semantics), then pack. */
export function reorderLayoutItem(items, id, targetId) {
  const list = readingOrder(items.map((it) => ({ ...it })));
  const from = list.findIndex((x) => x.id === id);
  const to = list.findIndex((x) => x.id === targetId);
  if (from < 0 || to < 0 || from === to) return packLayoutItems(list);
  const [moving] = list.splice(from, 1);
  list.splice(to, 0, moving);
  return packLayoutItems(list);
}

export function removeAndCompact(items, id) {
  return compactLayoutItems(items.filter((it) => it.id !== id));
}

export function normalizeConcept1Layout(layout) {
  if (!layout?.items?.length) return layout;
  const version = layout.version || 1;
  const items = compactLayoutItems(
    layout.items.map((it) => ({
      ...it,
      ...clampSpan(it.colSpan, it.rowSpan),
    })),
  );
  return { ...layout, version: Math.max(version, LAYOUT_ENGINE_VERSION), items };
}