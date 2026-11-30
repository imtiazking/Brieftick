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

/** Pack items upward into the earliest valid slots (masonry-style compaction). */
export function compactLayoutItems(items) {
  if (!items?.length) return [];
  const order = [...items].sort(
    (a, b) => a.row - b.row || a.col - b.col || String(a.id).localeCompare(String(b.id)),
  );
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
  const rowSize = parseFloat(style.gridAutoRows) || 200;
  const rowGap = parseFloat(style.rowGap || style.gap) || 14;
  const relY = Math.max(0, clientY - rect.top);
  const row = Math.max(1, Math.floor(relY / (rowSize + rowGap)) + 1);
  return { col, row };
}

export function moveLayoutItem(items, id, col, row) {
  const list = items.map((it) => ({ ...it }));
  const it = list.find((x) => x.id === id);
  if (!it) return compactLayoutItems(list);
  const { colSpan, rowSpan } = clampSpan(it.colSpan, it.rowSpan);
  let targetCol = Math.min(col, 12 - colSpan + 1);
  targetCol = Math.max(1, targetCol);
  it.col = targetCol;
  it.row = Math.max(1, row);
  it.colSpan = colSpan;
  it.rowSpan = rowSpan;
  return compactLayoutItems(list);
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