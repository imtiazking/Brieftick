import { esc, formatDate } from '../components.js';
import { isConnectedBackendActive } from '../platform/connected-mode.js';
import { DEMO_TODAY } from '../workflow-helpers.js';
import {
  mergeSessionDemoManualEvents,
  bindManualCalendarActions,
  bindCalendarAddMenu,
} from '../platform/calendar-manual-events.js';
import {
  readPersistedCalendarSelection,
  writePersistedCalendarSelection,
  filterEventsByCategory,
  enrichCalendarEvent,
  renderGroupedDayDetail,
  renderHoverPreviewList,
  cellIndicatorHtml,
  CALENDAR_DASHBOARD_FILTERS,
} from '../calendar-intelligence-shared.js';
import { requestConcept1MasonryRelayout } from './concept1-masonry.js';
import { onCalendarAddMenuKindClick, onCalendarAddMenuTriggerClick } from '../calendar-add-menu-delegation.js';
import { navigateToFullCalendarFromDashboard } from '../calendar-nav-shared.js';
import {
  getConnectedDashboardCalendar,
  refreshConnectedDashboardCalendar,
} from '../platform/connected-catalogue.js';
import { getState } from '../store.js';

const TOOLTIP_ID = 'ri-dash-c1-cal-tooltip';

function ymParts(ym) {
  const [y, mo] = String(ym).slice(0, 7).split('-').map(Number);
  return { y, mo };
}

function monthMeta(ym) {
  const { y, mo } = ymParts(ym);
  const first = new Date(Date.UTC(y, mo - 1, 1));
  const daysInMonth = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const startDow = (first.getUTCDay() + 6) % 7;
  const monthLabel = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return { y, mo, daysInMonth, startDow, monthLabel };
}

function ymFromIso(iso) {
  return String(iso || '').slice(0, 7);
}

function shiftYm(ym, delta) {
  const { y, mo } = ymParts(ym);
  const d = new Date(Date.UTC(y, mo - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function shiftYear(ym, deltaYears) {
  const { y, mo } = ymParts(ym);
  return `${y + deltaYears}-${String(mo).padStart(2, '0')}`;
}

function eventsForMonth(events, ym) {
  return (events || []).filter((e) => String(e.date || '').startsWith(`${ym}-`));
}

function eventsForDay(events, iso) {
  return (events || []).filter((e) => e.date === iso);
}

function eventsByDay(events, ym) {
  const byDay = new Map();
  for (const e of eventsForMonth(events, ym)) {
    const d = Number(String(e.date).slice(8, 10));
    if (!Number.isFinite(d)) continue;
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d).push(enrichCalendarEvent(e));
  }
  return byDay;
}

function resolveTodayIso(m) {
  if (isConnectedBackendActive()) {
    return new Date().toISOString().slice(0, 10);
  }
  return m.dataAsOfIso || DEMO_TODAY;
}

function renderCalendarGrid(ym, events, { todayIso, selectedIso }) {
  const { daysInMonth, startDow } = monthMeta(ym);
  const byDay = eventsByDay(events, ym);
  const head = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    .map((d) => `<span class="ri-dash-c1-cal__dow">${d}</span>`)
    .join('');
  const cells = [];
  for (let i = 0; i < startDow; i += 1) {
    cells.push('<span class="ri-dash-c1-cal__cell ri-dash-c1-cal__cell--pad" aria-hidden="true"></span>');
  }
  const todayDay = String(todayIso || '').slice(0, 7) === ym ? Number(String(todayIso).slice(8, 10)) : null;
  const selectedDay = String(selectedIso || '').slice(0, 7) === ym ? Number(String(selectedIso).slice(8, 10)) : null;
  for (let d = 1; d <= daysInMonth; d += 1) {
    const ev = byDay.get(d) || [];
    const has = ev.length > 0;
    const iso = `${ym}-${String(d).padStart(2, '0')}`;
    const classes = [
      'ri-dash-c1-cal__cell',
      todayDay === d ? 'ri-dash-c1-cal__cell--today' : '',
      selectedDay === d ? 'ri-dash-c1-cal__cell--selected' : '',
      has ? 'ri-dash-c1-cal__cell--event' : '',
    ]
      .filter(Boolean)
      .join(' ');
    const indicators = has ? cellIndicatorHtml(ev) : '';
    cells.push(
      `<button type="button" class="${classes}" data-c1-cal-day="${iso}" aria-pressed="${selectedDay === d ? 'true' : 'false'}" aria-label="${esc(formatDate(iso))}${has ? `, ${ev.length} event(s)` : ''}">
        <em>${d}</em>${indicators}
      </button>`,
    );
  }
  return `<div class="ri-dash-c1-cal__grid" data-c1-cal-grid>${head}${cells.join('')}</div>`;
}

function renderFilterChips(active) {
  return `<div class="ri-dash-c1-cal__filters" role="toolbar" aria-label="Calendar filters">
    ${CALENDAR_DASHBOARD_FILTERS.map(
      (f) =>
        `<button type="button" class="ri-dash-c1-cal__filter${active === f.id ? ' is-active' : ''}" data-c1-cal-filter="${esc(f.id)}" aria-pressed="${active === f.id ? 'true' : 'false'}">${esc(f.label)}</button>`,
    ).join('')}
  </div>`;
}

/** Embed serialised calendar events beside the widget for hydration after workspace repaints. */
export function embedConcept1CalendarPayload(events) {
  return `<script type="application/json" data-c1-cal-payload>${JSON.stringify(events || [])}</script>`;
}

export function renderConcept1MonthCalendar(m) {
  const todayIso = resolveTodayIso(m);
  const selectedIso = readPersistedCalendarSelection(todayIso);
  const ym = ymFromIso(selectedIso) || ymFromIso(todayIso);
  const operational = !!(m.operational || m.suppressDemo);
  const demo = !isConnectedBackendActive();
  let events = m.calendar?.available ? (m.calendar.events || []).map(enrichCalendarEvent) : [];
  if (demo && m.calendar?.available) {
    events = mergeSessionDemoManualEvents(events).map(enrichCalendarEvent);
  }
  const { monthLabel } = monthMeta(ym);
  const dayEvents = eventsForDay(events, selectedIso);

  const unavailable = !m.calendar?.available
    ? `<p class="ri-dash-c1-demo-tag">${esc(
        operational
          ? m.calendar?.reason ||
              'Tenant calendar data loads after an authorised connected session. No fabricated deadline events.'
          : `Demonstration layout only — ${m.calendar?.reason || 'calendar unavailable on this dashboard in connected mode'}. No fabricated deadline events.`,
      )}</p>`
    : '';

  const payload = m.calendar?.available ? embedConcept1CalendarPayload(events) : '';

  return `${payload}<div class="ri-dash-c1-cal" data-c1-cal-root role="application" aria-label="Regulatory calendar ${esc(monthLabel)}" data-c1-cal-ym="${esc(ym)}" data-c1-cal-selected="${esc(selectedIso)}" data-c1-cal-today="${esc(todayIso)}" data-c1-cal-filter="ALL" data-c1-cal-demo="${demo ? '1' : '0'}">
    <div class="ri-dash-c1-cal__head">
      <button type="button" class="ri-dash-c1-cal__nav" data-c1-cal-prev aria-label="Previous month">‹</button>
      <p class="ri-dash-c1-cal__month ri-dash-c1-serif" data-c1-cal-month-label>${esc(monthLabel)}</p>
      <button type="button" class="ri-dash-c1-cal__nav" data-c1-cal-next aria-label="Next month">›</button>
    </div>
    <div class="ri-dash-c1-cal__subhead">
      <button type="button" class="ri-ds-btn ri-ds-btn--secondary ri-dash-c1-cal__today" data-c1-cal-today>Today</button>
      <button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-c1-cal-year-prev aria-label="Previous year">«</button>
      <button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-c1-cal-year-next aria-label="Next year">»</button>
      <a class="ri-ds-link ri-dash-c1-cal__open" href="#/calendar" data-ri-cal-full-nav>Full calendar</a>
    </div>
    ${renderFilterChips('ALL')}
    ${renderCalendarGrid(ym, events, { todayIso, selectedIso })}
    ${renderGroupedDayDetail(selectedIso, dayEvents, { demo, compact: true })}
    ${unavailable}
  </div>`;
}

function readCalendarEventsFromRoot(root) {
  try {
    const script =
      root.previousElementSibling?.matches?.('[data-c1-cal-payload]')
        ? root.previousElementSibling
        : root.parentElement?.querySelector('[data-c1-cal-payload]');
    const raw = script?.textContent;
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(enrichCalendarEvent) : [];
  } catch {
    return [];
  }
}

function repaintCalendarRoot(root, events) {
  const ym = root.dataset.c1CalYm || new Date().toISOString().slice(0, 7);
  const selectedIso = root.dataset.c1CalSelected || '';
  const todayIso = root.dataset.c1CalToday || '';
  const filter = root.dataset.c1CalFilter || 'ALL';
  const filtered = filterEventsByCategory(events, filter);
  const { monthLabel } = monthMeta(ym);
  root.querySelector('[data-c1-cal-month-label]')?.replaceChildren(document.createTextNode(monthLabel));
  const oldGrid = root.querySelector('[data-c1-cal-grid]');
  if (oldGrid) {
    oldGrid.outerHTML = renderCalendarGrid(ym, filtered, { todayIso, selectedIso });
  }
  const dayEvents = selectedIso ? eventsForDay(filtered, selectedIso) : [];
  const demo = root.dataset.c1CalDemo === '1';
  const detail = root.querySelector('[data-c1-cal-detail]');
  const detailHtml = renderGroupedDayDetail(selectedIso, dayEvents, { demo, compact: true });
  if (detail) detail.outerHTML = detailHtml;
  else root.insertAdjacentHTML('beforeend', detailHtml);
  requestConcept1MasonryRelayout(root);
}

function ensureDashCalTooltip() {
  let tip = document.getElementById(TOOLTIP_ID);
  if (!tip) {
    tip = document.createElement('div');
    tip.id = TOOLTIP_ID;
    tip.className = 'ri-reg-cal-tooltip ri-dash-c1-panel';
    tip.hidden = true;
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);
  }
  return tip;
}

function positionTooltip(tip, rect) {
  const pad = 8;
  const top = Math.max(pad, rect.bottom + pad + window.scrollY);
  let left = rect.left + window.scrollX;
  if (left + 280 > window.innerWidth) left = window.innerWidth - 288;
  tip.style.top = `${top}px`;
  tip.style.left = `${left}px`;
}

function hideDashCalTooltip() {
  const tip = document.getElementById(TOOLTIP_ID);
  if (tip) tip.hidden = true;
}

function connectedWidgetEvents() {
  const body = getConnectedDashboardCalendar(getState());
  return (body?.events || []).map(enrichCalendarEvent);
}

function writeEmbeddedCalendarPayload(root, nextEvents) {
  const payload = root.previousElementSibling;
  if (payload?.matches?.('script[data-c1-cal-payload]')) {
    payload.textContent = JSON.stringify(nextEvents || []);
  }
}

export function hydrateConcept1DashboardCalendar(doc = document) {
  doc.querySelectorAll('[data-c1-cal-root]').forEach((root) => {
    let events = readCalendarEventsFromRoot(root);
    if (root.dataset.c1CalDemo === '1') {
      events = mergeSessionDemoManualEvents(events).map(enrichCalendarEvent);
    }

    const applyEventsToRoot = (next) => {
      events = next;
      writeEmbeddedCalendarPayload(root, events);
      repaintCalendarRoot(root, events);
    };

    const reloadEventsFromCache = () => {
      if (isConnectedBackendActive(getState())) {
        applyEventsToRoot(connectedWidgetEvents());
        return;
      }
      let next = readCalendarEventsFromRoot(root);
      if (root.dataset.c1CalDemo === '1') {
        next = mergeSessionDemoManualEvents(next).map(enrichCalendarEvent);
      }
      applyEventsToRoot(next);
    };

    const reloadEvents = async () => {
      if (isConnectedBackendActive(getState())) {
        await refreshConnectedDashboardCalendar(getState());
        applyEventsToRoot(connectedWidgetEvents());
        return;
      }
      reloadEventsFromCache();
    };

    const readEventsForActions = () => {
      let next = readCalendarEventsFromRoot(root);
      if (root.dataset.c1CalDemo === '1') {
        next = mergeSessionDemoManualEvents(next).map(enrichCalendarEvent);
      }
      return next;
    };
    bindManualCalendarActions(root, { getEvents: readEventsForActions, reload: reloadEvents });
    bindCalendarAddMenu(root, {
      getSelectedDate: () => root.dataset.c1CalSelected,
      onSaved: reloadEvents,
    });
    root.addEventListener('ri-cal-manual-saved', () => {
      void reloadEvents();
    });

    if (root.dataset.c1CalBound === '1') return;
    root.dataset.c1CalBound = '1';

    const setSelected = (iso) => {
      root.dataset.c1CalSelected = iso || '';
      writePersistedCalendarSelection(iso);
      repaintCalendarRoot(root, events);
    };

    if (!root.dataset.c1CalClickBound) {
      root.dataset.c1CalClickBound = '1';
      root.addEventListener(
        'click',
        (ev) => {
          const clickTarget =
            ev.target instanceof Element ? ev.target : ev.target?.parentElement instanceof Element ? ev.target.parentElement : null;
          if (!clickTarget) return;
          if (onCalendarAddMenuKindClick(ev, root)) return;
          const addMenuBtn = clickTarget.closest('[data-ri-cal-add-menu]');
          if (addMenuBtn && root.contains(addMenuBtn)) {
            onCalendarAddMenuTriggerClick(addMenuBtn);
            ev.stopPropagation();
            return;
          }
          const dayBtn = clickTarget.closest('[data-c1-cal-day]');
          if (dayBtn && root.contains(dayBtn)) {
            const iso = dayBtn.getAttribute('data-c1-cal-day');
            if (iso) {
              setSelected(iso);
              return;
            }
          }
          const chip = clickTarget.closest('[data-c1-cal-filter]');
          if (chip && root.contains(chip)) {
            ev.preventDefault();
            ev.stopPropagation();
            const id = chip.getAttribute('data-c1-cal-filter') || 'ALL';
            root.dataset.c1CalFilter = id;
            root.querySelectorAll('[data-c1-cal-filter]').forEach((b) => {
              const on = b === chip;
              b.classList.toggle('is-active', on);
              b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            repaintCalendarRoot(root, events);
            return;
          }
          if (clickTarget.closest('[data-c1-cal-prev]')) {
            root.dataset.c1CalYm = shiftYm(root.dataset.c1CalYm, -1);
            repaintCalendarRoot(root, events);
            return;
          }
          if (clickTarget.closest('[data-c1-cal-next]')) {
            root.dataset.c1CalYm = shiftYm(root.dataset.c1CalYm, 1);
            repaintCalendarRoot(root, events);
            return;
          }
          if (clickTarget.closest('[data-c1-cal-year-prev]')) {
            root.dataset.c1CalYm = shiftYear(root.dataset.c1CalYm, -1);
            repaintCalendarRoot(root, events);
            return;
          }
          if (clickTarget.closest('[data-c1-cal-year-next]')) {
            root.dataset.c1CalYm = shiftYear(root.dataset.c1CalYm, 1);
            repaintCalendarRoot(root, events);
            return;
          }
          if (clickTarget.closest('[data-c1-cal-today]')) {
            const today = root.dataset.c1CalToday;
            root.dataset.c1CalYm = ymFromIso(today);
            setSelected(today);
            return;
          }
          const fullNav = clickTarget.closest('[data-ri-cal-full-nav]');
          if (fullNav && root.contains(fullNav)) {
            ev.preventDefault();
            navigateToFullCalendarFromDashboard(root);
          }
        },
        true,
      );
    }

    let hoverTimer = null;
    root.addEventListener('pointerover', (ev) => {
      const dayBtn = ev.target.closest('[data-c1-cal-day]');
      if (!dayBtn || !root.contains(dayBtn)) return;
      if (hoverTimer) clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => {
        const tip = ensureDashCalTooltip();
        const iso = dayBtn.getAttribute('data-c1-cal-day') || '';
        const filter = root.dataset.c1CalFilter || 'ALL';
        const dayEvents = eventsForDay(filterEventsByCategory(events, filter), iso);
        tip.innerHTML = `<p class="ri-dash-c1-serif">${esc(formatDate(iso))}</p>${renderHoverPreviewList(dayEvents)}`;
        tip.hidden = false;
        positionTooltip(tip, dayBtn.getBoundingClientRect());
      }, 260);
    });
    root.addEventListener('pointerout', (ev) => {
      const dayBtn = ev.target.closest('[data-c1-cal-day]');
      if (!dayBtn) return;
      if (hoverTimer) clearTimeout(hoverTimer);
      hideDashCalTooltip();
    });
    root.addEventListener('mouseleave', () => hideDashCalTooltip());
  });
}