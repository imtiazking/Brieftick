/**
 * Full-page Regulatory Calendar — Concept 1 glass month grid (dashboard-approved visual).
 * Does not import or modify concept1-calendar.js (dashboard widget stays untouched).
 */
import { esc, formatDate, badge } from './components.js';
import {
  getState,
  getPublication,
  getAssessment,
  getObligation,
  getAction,
  getPolicy,
  getChange,
} from './store.js';
import { isConnectedBackendActive } from './platform/connected-mode.js';
import {
  fetchConnectedCalendar,
  calendarEventHref,
  summariseCalendar,
  normaliseCalendarWindow,
  KIND_LABEL,
} from './platform/connected-calendar.js';
import { DEMO_TODAY } from './workflow-helpers.js';
import { PRESENTATION_SCENARIO_EXCLUDED_FROM_ALL } from './seed-data.js';
import { tplToolbar, tplSegment, tplBtn, tplFilterChips } from './design-system/ops-layouts.js';
import { mountSelect } from './design-system/components/select.js';
import { dsIcons } from './design-system/icons.js';
import {
  calendarRegulatorCatalogue,
  calendarJurisdictionOptions,
  filterRegulatorsByJurisdiction,
  eventMatchesRegulatorFilter,
  JURISDICTION_ALL,
} from './regulatory-calendar-catalogue.js';
import {
  bindManualCalendarActions,
  calendarEventMetaLine,
  getDemoManualCalendarEvents,
  openManualCalendarDialog,
  renderManualEventActions,
} from './platform/calendar-manual-events.js';

const CATEGORY_FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'publication', label: 'Publications' },
  { id: 'consultation', label: 'Consultations' },
  { id: 'effective', label: 'Effective dates' },
  { id: 'obligation', label: 'Obligations' },
  { id: 'assessment', label: 'Assessments' },
  { id: 'action', label: 'Actions' },
  { id: 'policy', label: 'Policy reviews' },
  { id: 'manual', label: 'Manual' },
];

const KIND_TO_CATEGORY = {
  publication: 'publication',
  consultation: 'consultation',
  effective: 'effective',
  implementation: 'obligation',
  assessment: 'assessment',
  action: 'action',
  policy: 'policy',
  manual: 'manual',
};

const DEFAULT_WINDOW = 365;

const CALENDAR_WINDOW_OPTIONS = [
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
  { value: '180', label: '6 months' },
  { value: '365', label: '12 months' },
];

const CALENDAR_MONTH_OPTIONS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
].map((label, i) => ({ value: String(i + 1), label }));

const calSelectControllers = new WeakMap();
const calYearOptionValues = new WeakMap();

/** Calendar toolbar only — fixed flyout escapes panel stacking / clipping (DS-002). */
const calSelectFlyoutOpenCount = new WeakMap();
const calSelectFlyoutByRoot = new WeakMap();

function calendarSelectFlyout(root) {
  let fly = calSelectFlyoutByRoot.get(root);
  if (fly) return fly;
  fly = {
    mode: 'fixed',
    zIndex: 12080,
    panelClass: 'ri-reg-cal-select__panel',
    onOpenChange(open) {
      const next = Math.max(0, (calSelectFlyoutOpenCount.get(root) ?? 0) + (open ? 1 : -1));
      calSelectFlyoutOpenCount.set(root, next);
      root.classList.toggle('is-reg-cal-select-open', next > 0);
    },
  };
  calSelectFlyoutByRoot.set(root, fly);
  return fly;
}
const SELECTED_ISO_KEY = 'ri-reg-cal-selected-iso';

const pageStore = new WeakMap();

function readPersistedSelected(fallback = '') {
  try {
    const v = sessionStorage.getItem(SELECTED_ISO_KEY);
    return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : fallback;
  } catch {
    return fallback;
  }
}

function writePersistedSelected(iso) {
  if (!iso) return;
  try {
    sessionStorage.setItem(SELECTED_ISO_KEY, iso);
  } catch {
    /* ignore */
  }
}
const TOOLTIP_ID = 'ri-reg-cal-tooltip';
const HOVER_DELAY_MS = 280;

function categoryLabel(kind) {
  const cat = KIND_TO_CATEGORY[kind] || kind || 'event';
  const hit = CATEGORY_FILTERS.find((f) => f.id === cat);
  return hit?.label || kindLabel(kind);
}

function getFilteredEvents(root) {
  const store = pageStore.get(root) || { events: [] };
  const ui = readUiState(root);
  const catalogue = filterRegulatorsByJurisdiction(calendarRegulatorCatalogue(getState()), ui.jurisdiction);
  return filterEvents(store.events, { regulator: ui.reg, category: ui.category, catalogue });
}

function renderEventPreviewList(dayEvents, { compact = false } = {}) {
  const max = compact ? 4 : 12;
  const slice = dayEvents.slice(0, max);
  const extra = dayEvents.length > max ? `<li class="ri-reg-cal-more">+${dayEvents.length - max} more</li>` : '';
  if (!slice.length) return '';
  return `<ul class="ri-reg-cal-event-preview">${slice
    .map((e) => {
      const reg = e.regulator ? `<span class="ri-reg-cal-event-preview__reg">${esc(e.regulator)}</span>` : '';
      const st = e.status ? `<span class="ri-reg-cal-event-preview__status">${esc(String(e.status))}</span>` : '';
      return `<li>
        <span class="ri-reg-cal-event-preview__dot" aria-hidden="true"></span>
        <div class="ri-reg-cal-event-preview__body">
          <a class="ri-ds-link ri-ds-link--title" href="${esc(e.href)}">${esc(e.title)}</a>
          <span class="ri-reg-cal-event-preview__meta">${esc(e.kindLabel)}${reg ? ` · ${reg}` : ''}${st ? ` · ${st}` : ''}</span>
        </div>
      </li>`;
    })
    .join('')}${extra}</ul>`;
}

function operationalTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

function demoTodayIso() {
  return DEMO_TODAY;
}

function parseYm(isoOrYm) {
  const raw = String(isoOrYm || '').slice(0, 7);
  const [y, m] = raw.split('-').map(Number);
  if (!y || !m) return null;
  return { y, m, ym: `${y}-${String(m).padStart(2, '0')}` };
}

function ymFromIso(iso) {
  return parseYm(iso)?.ym || parseYm(demoTodayIso()).ym;
}

function addMonths(ym, delta) {
  const p = parseYm(ym);
  if (!p) return ym;
  const d = new Date(Date.UTC(p.y, p.m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function isoDay(y, m, d) {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function kindLabel(kind) {
  return KIND_LABEL[kind] || kind || 'Event';
}

function filterCalendarEventsForScenario(events, state) {
  const sid = state.scenarioId;
  const matchId = (e) => {
    const map = {
      Publication: () => getPublication(e.recordId)?.scenario,
      'Impact Assessment': () => getAssessment(e.recordId)?.scenario,
      Obligation: () => getObligation(e.recordId)?.scenario,
      Action: () => getAction(e.recordId)?.scenario,
      Policy: () => getPolicy(e.recordId)?.scenario,
      'Regulatory Change': () => getChange(e.recordId)?.scenario,
    };
    return map[e.recordType]?.();
  };
  if (!sid) return events;
  if (sid === 'all') {
    const excluded = new Set(PRESENTATION_SCENARIO_EXCLUDED_FROM_ALL);
    return events.filter((ev) => !excluded.has(matchId(ev)));
  }
  return events.filter((ev) => matchId(ev) === sid);
}

function resolveDemoRegulator(ev) {
  const type = ev.recordType;
  const id = ev.recordId;
  if (!type || !id) return '';
  const pubFrom =
    type === 'Publication'
      ? getPublication(id)
      : type === 'Impact Assessment'
        ? getPublication(getAssessment(id)?.publicationId)
        : type === 'Obligation'
          ? getPublication(getObligation(id)?.publicationId)
          : type === 'Action'
            ? getPublication(getAction(id)?.publicationId)
            : type === 'Policy'
              ? null
              : type === 'Regulatory Change'
                ? getPublication(getChange(id)?.publicationId)
                : null;
  if (pubFrom?.regulator) return pubFrom.regulator;
  if (type === 'Policy') return getPolicy(id)?.owner || '';
  return '';
}

function demoHref(ev) {
  const m = {
    Publication: 'publication',
    'Impact Assessment': 'assessment',
    Obligation: 'obligation',
    Action: 'action',
    Policy: 'policy',
    'Regulatory Change': 'change',
  };
  const seg = m[ev.recordType];
  return seg && ev.recordId ? `#/${seg}/${encodeURIComponent(ev.recordId)}` : '#/calendar';
}

function normalizeDemoEvents(state) {
  return filterCalendarEventsForScenario(state.calendarEvents, state).map((e) => ({
    id: e.id,
    date: e.date,
    kind: e.kind,
    title: e.title,
    recordId: e.recordId,
    recordType: e.recordType,
    href: demoHref(e),
    kindLabel: kindLabel(e.kind),
    regulator: resolveDemoRegulator(e),
    dataProvenance: 'demo',
    status: null,
  }));
}

function normalizeConnectedEvents(events) {
  return (events || []).map((e) => ({
    ...e,
    href: calendarEventHref(e),
    kindLabel: kindLabel(e.kind),
    regulator: e.regulator || e.regulatorAcronym || e.regulatorKey || e.acronym || '',
    eventSource: e.eventSource || (String(e.id || '').startsWith('CAL-M-') ? 'manual' : 'derived'),
    editable: e.editable ?? e.eventSource === 'manual',
  }));
}

function filterEvents(events, { regulator = '', category = 'ALL', catalogue = [] } = {}) {
  return events.filter((e) => {
    if (regulator && !eventMatchesRegulatorFilter(e, regulator, catalogue)) return false;
    if (category === 'ALL') return true;
    const cat = KIND_TO_CATEGORY[e.kind] || e.kind;
    return cat === category;
  });
}

function eventsForMonth(events, ym) {
  return events.filter((e) => String(e.date || '').startsWith(`${ym}-`));
}

function eventsForDay(events, iso) {
  return events.filter((e) => e.date === iso);
}

function kickerHtml(connected, demo) {
  if (connected) {
    return `<p class="ri-reg-calendar-page__kicker">Operational workspace</p>`;
  }
  if (demo) {
    return `<p class="ri-reg-calendar-page__kicker">Calendar workspace <span class="ri-reg-calendar-page__demo">Demonstration data · not operational</span></p>`;
  }
  return '';
}

function calEmpty(title, hint) {
  return `<div class="ri-reg-cal-detail ri-reg-cal-detail--empty">
    <h3 class="ri-dash-c1-serif ri-reg-cal-detail__heading">${esc(title)}</h3>
    ${hint ? `<p class="ri-dash-c1-muted">${esc(hint)}</p>` : ''}
  </div>`;
}

function monthLabel(ym) {
  const p = parseYm(ym);
  if (!p) return ym;
  const first = new Date(Date.UTC(p.y, p.m - 1, 1));
  return first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function buildMonthGrid(ym, todayIso, selectedIso, events) {
  const p = parseYm(ym);
  if (!p) return '';
  const { y, m } = p;
  const first = new Date(Date.UTC(y, m - 1, 1));
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const startDow = (first.getUTCDay() + 6) % 7;
  const monthEvents = eventsForMonth(events, p.ym);
  const byDay = new Map();
  monthEvents.forEach((e) => {
    const d = Number(String(e.date).slice(8, 10));
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d).push(e);
  });

  const head = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    .map((d) => `<span class="ri-dash-c1-cal__dow">${d}</span>`)
    .join('');
  const cells = [];
  for (let i = 0; i < startDow; i += 1) {
    cells.push('<span class="ri-dash-c1-cal__cell ri-dash-c1-cal__cell--pad" aria-hidden="true"></span>');
  }
  const todayDay = todayIso.startsWith(`${p.ym}-`) ? Number(todayIso.slice(8, 10)) : null;

  for (let d = 1; d <= daysInMonth; d += 1) {
    const ev = byDay.get(d) || [];
    const dayIso = isoDay(y, m, d);
    const isToday = todayDay === d;
    const isSelected = selectedIso === dayIso;
    const has = ev.length > 0;
    const cls = [
      'ri-dash-c1-cal__cell',
      isToday ? 'ri-reg-cal-day--today' : '',
      isSelected ? 'ri-dash-c1-cal__cell--selected' : '',
      has ? 'ri-dash-c1-cal__cell--event' : '',
    ]
      .filter(Boolean)
      .join(' ');
    cells.push(
      `<button type="button" class="${cls}" data-ri-reg-cal-day="${dayIso}" aria-label="${esc(formatDate(dayIso))}" aria-pressed="${isSelected ? 'true' : 'false'}"${isToday ? ' aria-current="date"' : ''}>
        <em>${d}</em>${has ? '<i aria-hidden="true"></i>' : ''}
      </button>`,
    );
  }

  return `<div class="ri-dash-c1-cal" role="application" aria-label="Regulatory calendar ${esc(monthLabel(p.ym))}">
    <p class="ri-dash-c1-cal__month ri-dash-c1-serif">${esc(monthLabel(p.ym))}</p>
    <div class="ri-dash-c1-cal__grid" data-ri-reg-cal-grid>${head}${cells.join('')}</div>
  </div>`;
}

function monthShortLabel(ym) {
  const p = parseYm(ym);
  if (!p) return ym;
  const first = new Date(Date.UTC(p.y, p.m - 1, 1));
  return first.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
}

function buildMiniMonthGrid(ym, todayIso, events) {
  const p = parseYm(ym);
  if (!p) return '';
  const { y, m } = p;
  const first = new Date(Date.UTC(y, m - 1, 1));
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const startDow = (first.getUTCDay() + 6) % 7;
  const monthEvents = eventsForMonth(events, p.ym);
  const byDay = new Map();
  monthEvents.forEach((e) => {
    const d = Number(String(e.date).slice(8, 10));
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d).push(e);
  });
  const cells = [];
  for (let i = 0; i < startDow; i += 1) {
    cells.push('<span class="ri-reg-cal-year-mini__pad" aria-hidden="true"></span>');
  }
  const todayDay = todayIso.startsWith(`${p.ym}-`) ? Number(todayIso.slice(8, 10)) : null;
  for (let d = 1; d <= daysInMonth; d += 1) {
    const ev = byDay.get(d) || [];
    const dayIso = isoDay(y, m, d);
    const isToday = todayDay === d;
    const has = ev.length > 0;
    const cls = ['ri-reg-cal-year-mini__day', isToday ? 'ri-reg-cal-year-mini__day--today' : '', has ? 'ri-reg-cal-year-mini__day--event' : '']
      .filter(Boolean)
      .join(' ');
    cells.push(
      `<span class="${cls}" data-ri-reg-cal-year-day="${dayIso}" title="${esc(formatDate(dayIso))}"><em>${d}</em>${has ? '<i aria-hidden="true"></i>' : ''}</span>`,
    );
  }
  return `<div class="ri-reg-cal-year-mini" aria-hidden="true">${cells.join('')}</div>`;
}

function buildYearGrid(year, todayIso, events) {
  const months = [];
  for (let m = 1; m <= 12; m += 1) {
    const ym = `${year}-${String(m).padStart(2, '0')}`;
    const monthEv = eventsForMonth(events, ym);
    const count = monthEv.length;
    months.push(`<article class="ri-reg-cal-year-month">
      <button type="button" class="ri-reg-cal-year-month__head" data-ri-reg-cal-open-month="${ym}">
        <span class="ri-reg-cal-year-month__title ri-dash-c1-serif">${esc(monthShortLabel(ym))}</span>
        ${count ? `<span class="ri-reg-cal-year-month__count">${count} event${count === 1 ? '' : 's'}</span>` : '<span class="ri-reg-cal-year-month__count ri-reg-cal-year-month__count--empty">No events</span>'}
      </button>
      ${buildMiniMonthGrid(ym, todayIso, events)}
    </article>`);
  }
  return `<div class="ri-reg-cal-year" role="navigation" aria-label="Regulatory calendar ${year}">
    <p class="ri-reg-cal-year__label ri-dash-c1-serif">${year}</p>
    <div class="ri-reg-cal-year-grid">${months.join('')}</div>
  </div>`;
}

function eventYearsFromEvents(events) {
  const years = new Set();
  (events || []).forEach((e) => {
    const y = Number(String(e.date || '').slice(0, 4));
    if (y >= 1970 && y <= 2100) years.add(y);
  });
  return [...years];
}

function renderDayDetail(selectedIso, events, { demo }) {
  if (!selectedIso) {
    return calEmpty('Select a date', 'Choose a day on the calendar to see regulatory events.');
  }
  const dayEvents = eventsForDay(events, selectedIso);
  if (!dayEvents.length) {
    return calEmpty(formatDate(selectedIso), 'No regulatory events scheduled for this date.');
  }
  const items = dayEvents
    .map((e) => {
      const uat = e.dataProvenance === 'uat_authorised' ? ` ${badge('Authorised UAT', 'info')}` : '';
      const reg = e.regulator ? `<span class="ri-reg-cal-detail__reg">${esc(e.regulator)}</span>` : '';
      const st = e.status ? `<span class="ri-dash-c1-muted"> · ${esc(String(e.status))}</span>` : '';
      const meta = calendarEventMetaLine(e);
      return `<li data-cal-detail-item>
        <a class="ri-ds-link ri-ds-link--title" href="${esc(e.href)}">${esc(e.title)}</a>
        <span class="ri-reg-cal-detail__meta">${esc(e.kindLabel)}${st}${uat}${reg} ${meta}</span>
        ${renderManualEventActions(e)}
      </li>`;
    })
    .join('');
  return `<div class="ri-reg-cal-detail">
    <h3 class="ri-dash-c1-serif ri-reg-cal-detail__heading">${esc(formatDate(selectedIso))}</h3>
    <ul class="ri-dash-c1-cal__events ri-reg-cal-detail__list">${items}</ul>
  </div>`;
}

function renderListView(events, meta) {
  if (!events.length) {
    return `${calEmpty('No events in this view', meta?.rangeText || 'Adjust filters or widen the calendar window.')}`;
  }
  const rows = events
    .slice()
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .map(
      (e) => `<div class="ri-ds-link-row" data-cal-item data-cal-date="${esc(e.date)}">
        <a class="ri-ds-link ri-ds-link--compact ri-link-title" href="${esc(e.href)}">${esc(e.title)}</a>
        <span class="ri-ds-link-meta">${formatDate(e.date)} · ${esc(e.kindLabel)}${e.regulator ? ` · ${esc(e.regulator)}` : ''}</span>
      </div>`,
    )
    .join('');
  const title = meta?.rangeText ? meta.rangeText : `${events.length} event(s)`;
  return `<header class="ri-dash-c1-panel__head">
    <h2 class="ri-dash-c1-serif">${esc(title)}</h2>
  </header>
  <div class="ri-ds-link-list ri-reg-cal-list">${rows}</div>`;
}

function yearOptionsForCalendar(ym, todayIso, eventYears = []) {
  const p = parseYm(ym) || parseYm(ymFromIso(todayIso));
  const todayY = parseYm(todayIso)?.y || p.y;
  let minY = Math.min(todayY - 1, p.y - 10, ...(eventYears.length ? eventYears : [todayY]));
  let maxY = Math.max(todayY + 5, p.y + 10, ...(eventYears.length ? eventYears : [todayY]));
  if (maxY - minY < 12) {
    minY -= 4;
    maxY += 4;
  }
  const years = [];
  for (let y = minY; y <= maxY; y += 1) years.push({ value: String(y), label: String(y) });
  return years;
}

function tplCalSelectHost(hostKey) {
  return `<div class="ri-ds-field ri-ds-field--inline ri-reg-cal-select-field">
    <div class="ri-reg-cal-select-host" data-ri-reg-cal-select-host="${esc(hostKey)}"></div>
  </div>`;
}

function monthYearSelects() {
  return {
    month: tplCalSelectHost('month'),
    year: tplCalSelectHost('year'),
  };
}

function calendarYearOptions(root) {
  const ui = readUiState(root);
  const store = pageStore.get(root) || {};
  const todayIso = store.todayIso || demoTodayIso();
  return yearOptionsForCalendar(ui.ym, todayIso, eventYearsFromEvents(store.events));
}

function applyYmFromParts(root, { y, m }) {
  if (!y || !m) return;
  writeUiState(root, { ym: `${y}-${String(m).padStart(2, '0')}` });
  paint(root);
}

function destroyCalSelects(root) {
  const ctrls = calSelectControllers.get(root);
  if (!ctrls) return;
  Object.values(ctrls).forEach((c) => c?.destroy?.());
  calSelectControllers.delete(root);
  calYearOptionValues.delete(root);
  calSelectFlyoutOpenCount.delete(root);
  calSelectFlyoutByRoot.delete(root);
  root.classList.remove('is-reg-cal-select-open');
}

function remountYearSelect(root, options) {
  const ui = readUiState(root);
  const p = parseYm(ui.ym);
  if (!p) return;
  const host = root.querySelector('[data-ri-reg-cal-select-host="year"]');
  if (!host) return;
  const ctrls = calSelectControllers.get(root) || {};
  const flyout = calendarSelectFlyout(root);
  ctrls.year?.destroy();
  host.innerHTML = '';
  ctrls.year = mountSelect(host, {
    id: 'ri-reg-cal-year',
    label: 'Year',
    options,
    flyout,
    value: String(p.y),
    onChange: (v) => {
      const uiNow = readUiState(root);
      const pm = parseYm(uiNow.ym)?.m ?? p.m;
      applyYmFromParts(root, { y: Number(v), m: pm });
    },
  });
  calSelectControllers.set(root, ctrls);
  calYearOptionValues.set(root, new Set(options.map((o) => o.value)));
}

function mountCalSelects(root) {
  destroyCalSelects(root);
  const state = getState();
  const ui = readUiState(root);
  const p = parseYm(ui.ym) || parseYm(ymFromIso(demoTodayIso()));
  const yearOptions = calendarYearOptions(root);
  const ctrls = {};
  const flyout = calendarSelectFlyout(root);

  const host = (key) => root.querySelector(`[data-ri-reg-cal-select-host="${key}"]`);

  const monthHost = host('month');
  if (monthHost) {
    monthHost.innerHTML = '';
    ctrls.month = mountSelect(monthHost, {
      id: 'ri-reg-cal-month',
      label: 'Month',
      options: CALENDAR_MONTH_OPTIONS,
      flyout,
      value: String(p.m),
      onChange: (v) => {
        const uiNow = readUiState(root);
        const py = parseYm(uiNow.ym)?.y ?? p.y;
        applyYmFromParts(root, { y: py, m: Number(v) });
      },
    });
  }

  const yearHost = host('year');
  if (yearHost) {
    yearHost.innerHTML = '';
    ctrls.year = mountSelect(yearHost, {
      id: 'ri-reg-cal-year',
      label: 'Year',
      options: yearOptions,
      flyout,
      value: String(p.y),
      onChange: (v) => {
        const uiNow = readUiState(root);
        const pm = parseYm(uiNow.ym)?.m ?? p.m;
        applyYmFromParts(root, { y: Number(v), m: pm });
      },
    });
    calYearOptionValues.set(root, new Set(yearOptions.map((o) => o.value)));
  }

  const windowHost = host('window');
  if (windowHost) {
    windowHost.innerHTML = '';
    ctrls.window = mountSelect(windowHost, {
      id: 'ri-reg-cal-window',
      label: 'Window',
      options: CALENDAR_WINDOW_OPTIONS,
      flyout,
      value: String(ui.windowDays),
      onChange: (v) => {
        writeUiState(root, { windowDays: normaliseCalendarWindow(v) });
        if (readUiState(root).connected) loadConnectedEvents(root);
        else paint(root);
      },
    });
  }

  const jurisdictionHost = host('jurisdiction');
  if (jurisdictionHost) {
    jurisdictionHost.innerHTML = '';
    ctrls.jurisdiction = mountSelect(jurisdictionHost, {
      id: 'ri-reg-cal-jurisdiction',
      label: 'Jurisdiction',
      options: calendarJurisdictionOptions(state),
      flyout,
      value: ui.jurisdiction,
      onChange: (v) => {
        writeUiState(root, { jurisdiction: v });
        refreshRegulatorSelect(root);
        paint(root);
      },
    });
  }

  const regulatorHost = host('regulator');
  if (regulatorHost) {
    regulatorHost.innerHTML = '';
    ctrls.regulator = mountSelect(regulatorHost, {
      id: 'ri-reg-cal-reg',
      label: 'Regulator',
      placeholder: 'All regulators',
      searchable: true,
      flyout,
      options: regulatorSelectOptions(state, ui.jurisdiction),
      value: ui.reg,
      onChange: (v) => {
        writeUiState(root, { reg: v });
        paint(root);
      },
    });
  }

  calSelectControllers.set(root, ctrls);
}

function readUiState(root) {
  return {
    ym: root.dataset.riRegYm || ymFromIso(demoTodayIso()),
    selected: root.dataset.riRegSelected || readPersistedSelected(''),
    view: root.dataset.riRegView || 'month',
    reg: root.dataset.riRegReg || '',
    jurisdiction: root.dataset.riRegJurisdiction ?? JURISDICTION_ALL,
    category: root.dataset.riRegCat || 'ALL',
    windowDays: normaliseCalendarWindow(root.dataset.riRegWindow || DEFAULT_WINDOW),
    connected: root.dataset.riRegConnected === '1',
    demo: root.dataset.riRegDemo === '1',
  };
}

function writeUiState(root, patch) {
  if (patch.ym != null) root.dataset.riRegYm = patch.ym;
  if (patch.selected != null) {
    root.dataset.riRegSelected = patch.selected;
    writePersistedSelected(patch.selected);
  }
  if (patch.view != null) root.dataset.riRegView = patch.view;
  if (patch.reg != null) root.dataset.riRegReg = patch.reg;
  if (patch.jurisdiction != null) root.dataset.riRegJurisdiction = patch.jurisdiction;
  if (patch.category != null) root.dataset.riRegCat = patch.category;
  if (patch.windowDays != null) root.dataset.riRegWindow = String(patch.windowDays);
}

function ensureYearSelectOptions(root) {
  const ui = readUiState(root);
  const p = parseYm(ui.ym);
  if (!p) return;
  let want = calendarYearOptions(root);
  const have = calYearOptionValues.get(root) || new Set();
  if (!have.has(String(p.y))) {
    want = [...want, { value: String(p.y), label: String(p.y) }];
  }
  if (want.some((opt) => !have.has(opt.value))) {
    remountYearSelect(root, want);
  }
}

function syncMonthYearSelects(root) {
  const ui = readUiState(root);
  const p = parseYm(ui.ym);
  if (!p) return;
  ensureYearSelectOptions(root);
  const ctrls = calSelectControllers.get(root);
  if (!ctrls) return;
  if (ctrls.month?.getValue() !== String(p.m)) ctrls.month.setValue(String(p.m));
  if (ctrls.year?.getValue() !== String(p.y)) ctrls.year.setValue(String(p.y));
}

function regulatorSelectOptions(state, jurisdiction) {
  const catalogue = filterRegulatorsByJurisdiction(calendarRegulatorCatalogue(state), jurisdiction);
  return [
    { value: '', label: 'All regulators' },
    ...catalogue.map((e) => ({ value: e.filterValue, label: e.name })),
  ];
}

function refreshRegulatorSelect(root) {
  const state = getState();
  const ui = readUiState(root);
  const host = root.querySelector('[data-ri-reg-cal-select-host="regulator"]');
  if (!host) return;
  const options = regulatorSelectOptions(state, ui.jurisdiction);
  const prior = ui.reg;
  const stillValid = options.some((o) => o.value === prior);
  const nextReg = stillValid ? prior : '';
  if (!stillValid) writeUiState(root, { reg: '' });
  const ctrls = calSelectControllers.get(root) || {};
  const flyout = calendarSelectFlyout(root);
  ctrls.regulator?.destroy();
  host.innerHTML = '';
  ctrls.regulator = mountSelect(host, {
    id: 'ri-reg-cal-reg',
    label: 'Regulator',
    placeholder: 'All regulators',
    searchable: true,
    flyout,
    options,
    value: nextReg,
    onChange: (v) => {
      writeUiState(root, { reg: v });
      paint(root);
    },
  });
  calSelectControllers.set(root, ctrls);
}

function syncViewSegment(root) {
  const ui = readUiState(root);
  root.querySelectorAll('[data-ri-reg-cal-view]').forEach((btn) => {
    const id = btn.getAttribute('data-ri-reg-cal-view') || 'month';
    const on = id === ui.view;
    btn.classList.toggle('is-selected', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function syncMonthSelection(root) {
  const ui = readUiState(root);
  const store = pageStore.get(root) || {};
  const todayIso = store.todayIso || demoTodayIso();
  const { selected } = ui;
  root.querySelectorAll('[data-ri-reg-cal-day]').forEach((cell) => {
    const iso = cell.getAttribute('data-ri-reg-cal-day') || '';
    const isToday = iso === todayIso;
    const isSelected = iso === selected;
    cell.classList.toggle('ri-reg-cal-day--today', isToday);
    cell.classList.toggle('ri-dash-c1-cal__cell--selected', isSelected);
    cell.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    if (isToday) cell.setAttribute('aria-current', 'date');
    else cell.removeAttribute('aria-current');
  });
}

function updateDetailPanel(root) {
  const ui = readUiState(root);
  const filtered = getFilteredEvents(root);
  const host = root.querySelector('[data-ri-reg-cal-detail-host]');
  if (host) host.innerHTML = renderDayDetail(ui.selected, filtered, { demo: ui.demo });
}

function paint(root, { closePopover = true } = {}) {
  const ui = readUiState(root);
  const store = pageStore.get(root) || { events: [], meta: {}, todayIso: demoTodayIso() };
  const todayIso = store.todayIso;
  const filtered = filterEvents(store.events, { regulator: ui.reg, category: ui.category });
  const monthHost = root.querySelector('[data-ri-reg-cal-month-host]');
  const detailHost = root.querySelector('[data-ri-reg-cal-detail-host]');
  const listHost = root.querySelector('[data-ri-reg-cal-list-host]');
  const status = root.querySelector('[data-ri-reg-cal-status]');

  if (closePopover) closeDayPopover(root);

  if (ui.view === 'list') {
    if (monthHost) monthHost.hidden = true;
    if (detailHost?.parentElement) detailHost.parentElement.hidden = true;
    if (listHost) {
      listHost.hidden = false;
      listHost.innerHTML = `<section class="ri-dash-c1-panel ri-reg-calendar-page__list-panel">${renderListView(filtered, store.meta)}</section>`;
    }
  } else if (ui.view === 'year') {
    const p = parseYm(ui.ym);
    if (monthHost) {
      monthHost.hidden = false;
      monthHost.innerHTML = p ? buildYearGrid(p.y, todayIso, filtered) : '';
    }
    if (detailHost) {
      if (detailHost.parentElement) detailHost.parentElement.hidden = false;
      detailHost.innerHTML = renderDayDetail(ui.selected, filtered, { demo: ui.demo });
    }
    if (listHost) listHost.hidden = true;
  } else {
    if (monthHost) {
      monthHost.hidden = false;
      monthHost.innerHTML = buildMonthGrid(ui.ym, todayIso, ui.selected, filtered);
    }
    if (detailHost) {
      if (detailHost.parentElement) detailHost.parentElement.hidden = false;
      detailHost.innerHTML = renderDayDetail(ui.selected, filtered, { demo: ui.demo });
    }
    if (listHost) listHost.hidden = true;
  }

  syncMonthYearSelects(root);
  syncViewSegment(root);

  if (status && store.meta.rangeText) status.textContent = store.meta.rangeText;
}

/** Delegated clicks on the month host — grid HTML is replaced on paint; dots do not gate selection. */
function bindMonthGridDelegation(root) {
  const host = root.querySelector('[data-ri-reg-cal-month-host]');
  if (!host || host.dataset.riRegCalGridBound === '1') return;
  host.dataset.riRegCalGridBound = '1';
  host.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-ri-reg-cal-day]');
    if (!btn || !host.contains(btn)) return;
    activateDayFromCell(root, btn);
  });
}


function ensureTooltip() {
  let tip = document.getElementById(TOOLTIP_ID);
  if (!tip) {
    tip = document.createElement('div');
    tip.id = TOOLTIP_ID;
    tip.className = 'ri-reg-cal-tooltip';
    tip.setAttribute('role', 'tooltip');
    tip.hidden = true;
    document.body.appendChild(tip);
  }
  return tip;
}

function hideHoverTooltip() {
  const tip = document.getElementById(TOOLTIP_ID);
  if (tip) {
    tip.hidden = true;
    tip.innerHTML = '';
  }
  if (hoverTimer) {
    clearTimeout(hoverTimer);
    hoverTimer = null;
  }
}

let hoverTimer = null;
let openPopoverRoot = null;
let popoverDismissListeners = null;

function renderTooltipHtml(iso, dayEvents) {
  const count = dayEvents.length;
  const cats = [...new Set(dayEvents.map((e) => categoryLabel(e.kind)))].slice(0, 5);
  const catLine = cats.length ? `<p class="ri-reg-cal-tooltip__cats">${cats.map((c) => esc(c)).join(' · ')}</p>` : '';
  const summary =
    count === 0
      ? '<p class="ri-reg-cal-tooltip__empty">No regulatory events scheduled for this date.</p>'
      : `<p class="ri-reg-cal-tooltip__count">${count} event${count === 1 ? '' : 's'}</p>${renderEventPreviewList(dayEvents, { compact: true })}`;
  return `<p class="ri-reg-cal-tooltip__date ri-dash-c1-serif">${esc(formatDate(iso))}</p>${catLine}${summary}`;
}

function positionFloatingEl(el, anchorRect) {
  const pad = 10;
  const gap = 8;
  const rect = { w: el.offsetWidth, h: el.offsetHeight };
  let top = anchorRect.bottom + gap;
  let left = anchorRect.left + anchorRect.width / 2 - rect.w / 2;
  if (top + rect.h > window.innerHeight - pad) top = anchorRect.top - gap - rect.h;
  if (top < pad) top = pad;
  if (left < pad) left = pad;
  if (left + rect.w > window.innerWidth - pad) left = window.innerWidth - pad - rect.w;
  el.style.top = `${Math.round(top)}px`;
  el.style.left = `${Math.round(left)}px`;
}

function showHoverTooltip(root, cell) {
  const iso = cell.getAttribute('data-ri-reg-cal-day');
  if (!iso) return;
  const dayEvents = eventsForDay(getFilteredEvents(root), iso);
  const tip = ensureTooltip();
  tip.innerHTML = renderTooltipHtml(iso, dayEvents);
  tip.hidden = false;
  positionFloatingEl(tip, cell.getBoundingClientRect());
}

function ensurePopover() {
  let pop = document.getElementById('ri-reg-cal-popover');
  if (!pop) {
    pop = document.createElement('div');
    pop.id = 'ri-reg-cal-popover';
    pop.className = 'ri-reg-cal-popover ri-dash-c1-panel';
    pop.dataset.riRegCalPopover = '1';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-modal', 'true');
    pop.setAttribute('aria-labelledby', 'ri-reg-cal-popover-title');
    pop.hidden = true;
    pop.tabIndex = -1;
    document.body.appendChild(pop);
  }
  return pop;
}

function renderPopoverContent(iso, dayEvents, { demo }) {
  const count = dayEvents.length;
  const title = formatDate(iso);
  if (!count) {
    return `<header class="ri-reg-cal-popover__head">
      <h3 id="ri-reg-cal-popover-title" class="ri-dash-c1-serif">${esc(title)}</h3>
      <button type="button" class="ri-reg-cal-popover__close" data-ri-reg-cal-popover-close aria-label="Close">×</button>
    </header>
    <p class="ri-dash-c1-muted">No regulatory events scheduled for this date.</p>
    ${demo ? '<p class="ri-reg-cal-popover__demo">Demonstration data · not operational</p>' : ''}`;
  }
  const cats = [...new Set(dayEvents.map((e) => categoryLabel(e.kind)))];
  return `<header class="ri-reg-cal-popover__head">
    <h3 id="ri-reg-cal-popover-title" class="ri-dash-c1-serif">${esc(title)}</h3>
    <button type="button" class="ri-reg-cal-popover__close" data-ri-reg-cal-popover-close aria-label="Close">×</button>
  </header>
  <p class="ri-reg-cal-popover__summary">${count} regulatory event${count === 1 ? '' : 's'} · ${esc(cats.join(', '))}</p>
  ${renderEventPreviewList(dayEvents)}
  ${demo ? '<p class="ri-reg-cal-popover__demo">Demonstration data · not operational</p>' : ''}`;
}

function closeDayPopover(root) {
  const pop = document.getElementById('ri-reg-cal-popover');
  if (pop) {
    pop.hidden = true;
    pop.innerHTML = '';
    pop.removeAttribute('data-ri-reg-cal-anchor');
  }
  if (popoverDismissListeners) {
    document.removeEventListener('pointerdown', popoverDismissListeners.onPointer);
    document.removeEventListener('keydown', popoverDismissListeners.onKey);
    popoverDismissListeners = null;
  }
  openPopoverRoot = null;
  hideHoverTooltip();
}

function openDayPopover(root, iso, anchorEl) {
  const ui = readUiState(root);
  const dayEvents = eventsForDay(getFilteredEvents(root), iso);
  const pop = ensurePopover();
  pop.innerHTML = renderPopoverContent(iso, dayEvents, { demo: ui.demo });
  pop.hidden = false;
  pop.dataset.riRegCalAnchor = iso;
  openPopoverRoot = root;
  requestAnimationFrame(() => {
    positionFloatingEl(pop, anchorEl.getBoundingClientRect());
    pop.querySelector('[data-ri-reg-cal-popover-close]')?.focus();
  });

  const onPointer = (ev) => {
    if (pop.contains(ev.target)) return;
    if (ev.target.closest('[data-ri-reg-cal-day]')) return;
    closeDayPopover(root);
  };
  const onKey = (ev) => {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      closeDayPopover(root);
      anchorEl.focus();
    }
  };
  popoverDismissListeners = { onPointer, onKey };
  setTimeout(() => {
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
  }, 0);
  pop.querySelector('[data-ri-reg-cal-popover-close]')?.addEventListener('click', () => {
    closeDayPopover(root);
    anchorEl.focus();
  });
}

function selectCalendarDay(root, iso, anchorEl) {
  if (!iso || !anchorEl) return;
  closeDayPopover(root);
  writeUiState(root, { selected: iso });
  syncMonthSelection(root);
  updateDetailPanel(root);
  openDayPopover(root, iso, anchorEl);
}

function activateDayFromCell(root, dayEl) {
  if (!dayEl) return;
  const iso = dayEl.getAttribute('data-ri-reg-cal-day');
  if (!iso) return;
  selectCalendarDay(root, iso, dayEl);
}

async function loadConnectedEvents(root) {
  const ui = readUiState(root);
  const status = root.querySelector('[data-ri-reg-cal-status]');
  if (status) {
    status.textContent = 'Loading tenant calendar…';
    status.removeAttribute('role');
  }
  try {
    const body = await fetchConnectedCalendar(getState(), ui.windowDays);
    const events = normalizeConnectedEvents(body.events);
    pageStore.set(root, {
      events,
      meta: { rangeText: summariseCalendar(body) },
      todayIso: operationalTodayIso(),
    });
    if (status) status.textContent = summariseCalendar(body);
    paint(root);
  } catch (e) {
    if (status) {
      status.textContent = `Calendar unavailable: ${e?.message || 'calendar_unavailable'}`;
      status.setAttribute('role', 'alert');
    }
    pageStore.set(root, { events: [], meta: {}, todayIso: operationalTodayIso() });
    paint(root);
  }
}

function bindControls(root) {
  if (root.dataset.riRegCalBound === '1') return;
  root.dataset.riRegCalBound = '1';

  mountCalSelects(root);

  const ui0 = readUiState(root);
  if (ui0.connected || ui0.demo) {
    bindManualCalendarActions(root, {
      getEvents: () => pageStore.get(root)?.events || [],
      reload: () => (ui0.connected ? loadConnectedEvents(root) : reloadDemoCalendar(root)),
    });
    root.querySelector('[data-ri-reg-cal-add-manual]')?.addEventListener('click', () => {
      const ui = readUiState(root);
      openManualCalendarDialog({
        mode: 'create',
        defaultDate: ui.selected || pageStore.get(root)?.todayIso || operationalTodayIso(),
        onSaved: () => (readUiState(root).connected ? loadConnectedEvents(root) : reloadDemoCalendar(root)),
      });
    });
  }

function reloadDemoCalendar(root) {
  const state = getState();
  const base = normalizeDemoEvents(state);
  const manual = getDemoManualCalendarEvents();
  pageStore.set(root, {
    events: [...base, ...manual],
    meta: { rangeText: 'Demonstration data · manual events stored in session only' },
    todayIso: demoTodayIso(),
  });
  paint(root);
}

  root.querySelector('[data-ri-reg-cal-prev]')?.addEventListener('click', () => {
    const ui = readUiState(root);
    const step = ui.view === 'year' ? 12 : 1;
    writeUiState(root, { ym: addMonths(ui.ym, -step) });
    paint(root);
  });
  root.querySelector('[data-ri-reg-cal-next]')?.addEventListener('click', () => {
    const ui = readUiState(root);
    const step = ui.view === 'year' ? 12 : 1;
    writeUiState(root, { ym: addMonths(ui.ym, step) });
    paint(root);
  });
  root.querySelector('[data-ri-reg-cal-today]')?.addEventListener('click', () => {
    const store = pageStore.get(root);
    const todayIso = store?.todayIso || demoTodayIso();
    writeUiState(root, { ym: ymFromIso(todayIso), selected: todayIso });
    paint(root, { closePopover: false });
    const cell = root.querySelector(`[data-ri-reg-cal-day="${todayIso}"]`);
    if (cell) openDayPopover(root, todayIso, cell);
    else updateDetailPanel(root);
  });

  root.querySelectorAll('[data-ri-reg-cal-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      writeUiState(root, { view: btn.getAttribute('data-ri-reg-cal-view') || 'month' });
      paint(root);
    });
  });

  root.addEventListener('click', (ev) => {
    const openMonth = ev.target.closest('[data-ri-reg-cal-open-month]');
    if (openMonth && root.contains(openMonth)) {
      const ym = openMonth.getAttribute('data-ri-reg-cal-open-month');
      if (!ym) return;
      writeUiState(root, { view: 'month', ym });
      paint(root);
      return;
    }
    const yearDay = ev.target.closest('[data-ri-reg-cal-year-day]');
    if (yearDay && root.contains(yearDay)) {
      const iso = yearDay.getAttribute('data-ri-reg-cal-year-day');
      if (!iso) return;
      writeUiState(root, { view: 'month', ym: ymFromIso(iso), selected: iso });
      paint(root, { closePopover: false });
      const cell = root.querySelector(`[data-ri-reg-cal-day="${iso}"]`);
      if (cell) openDayPopover(root, iso, cell);
      else updateDetailPanel(root);
    }
  });

  root.querySelectorAll('[data-ri-reg-cal-category]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const id = chip.getAttribute('data-ri-reg-cal-category') || 'ALL';
      writeUiState(root, { category: id });
      root.querySelectorAll('[data-ri-reg-cal-category]').forEach((c) => {
        const on = c === chip;
        c.classList.toggle('is-selected', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      paint(root);
    });
  });

  root.addEventListener('pointerover', (ev) => {
    const dayBtn = ev.target.closest('[data-ri-reg-cal-day]');
    if (!dayBtn || !root.contains(dayBtn)) return;
    if (hoverTimer) clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => showHoverTooltip(root, dayBtn), HOVER_DELAY_MS);
  });
  root.addEventListener('pointerout', (ev) => {
    const dayBtn = ev.target.closest('[data-ri-reg-cal-day]');
    if (!dayBtn) return;
    const related = ev.relatedTarget;
    if (related && (dayBtn.contains(related) || document.getElementById(TOOLTIP_ID)?.contains(related))) return;
    hideHoverTooltip();
  });
  root.addEventListener('focusin', (ev) => {
    const dayBtn = ev.target.closest('[data-ri-reg-cal-day]');
    if (!dayBtn || !root.contains(dayBtn)) return;
    showHoverTooltip(root, dayBtn);
  });
  root.addEventListener('focusout', (ev) => {
    const dayBtn = ev.target.closest('[data-ri-reg-cal-day]');
    if (!dayBtn) return;
    if (ev.relatedTarget && dayBtn.contains(ev.relatedTarget)) return;
    hideHoverTooltip();
  });
  if (!root.dataset.riRegCalLeaveBound) {
    root.dataset.riRegCalLeaveBound = '1';
    root.addEventListener('mouseleave', () => hideHoverTooltip());
  }

  bindMonthGridDelegation(root);
}

export function renderRegulatoryCalendarPage(state = getState(), { banners = '' } = {}) {
  const connected = isConnectedBackendActive(state);
  const demo = !connected;
  const todayIso = connected ? operationalTodayIso() : demoTodayIso();
  const initialYm = ymFromIso(todayIso);
  const initialSelected = readPersistedSelected(todayIso);
  const defaultJurisdiction = JURISDICTION_ALL;
  const eventsForRange = demo ? normalizeDemoEvents(state) : [];
  const { month, year } = monthYearSelects();

  const events = eventsForRange;
  const filtered = filterEvents(events, { regulator: '', category: 'ALL', catalogue: calendarRegulatorCatalogue(state) });
  const monthHtml = buildMonthGrid(initialYm, todayIso, initialSelected, filtered);
  const detailHtml = renderDayDetail(initialSelected, filtered, { demo });
  const demoRange = demo
    ? `Demonstration events · ${filtered.length} in scenario · anchored to ${formatDate(DEMO_TODAY)}`
    : '';

  return `<div class="ri-reg-calendar-page ri-dash-concept--1" data-ri-reg-calendar
    data-ri-reg-connected="${connected ? '1' : '0'}"
    data-ri-reg-demo="${demo ? '1' : '0'}"
    data-ri-reg-ym="${esc(initialYm)}"
    data-ri-reg-selected="${esc(initialSelected)}"
    data-ri-reg-view="month"
    data-ri-reg-reg=""
    data-ri-reg-jurisdiction="${esc(defaultJurisdiction)}"
    data-ri-reg-cat="ALL"
    data-ri-reg-window="${DEFAULT_WINDOW}">
    ${banners}
    <header class="ri-reg-calendar-page__head">
      ${kickerHtml(connected, demo)}
      <h1 class="ri-dash-c1-serif ri-reg-calendar-page__title">Regulatory Calendar</h1>
      <p class="ri-dash-c1-panel__sub">Month, year, and list views with jurisdiction and regulator filters, deadline indicators, and tenant-scoped events.</p>
    </header>
    <section class="ri-dash-c1-panel ri-reg-calendar-page__controls">
    ${tplToolbar(`
      ${tplSegment(
        [
          { id: 'month', label: 'Month' },
          { id: 'year', label: 'Year' },
          { id: 'list', label: 'List' },
        ],
        'month',
        'data-ri-reg-cal-view',
      )}
      ${tplBtn('Today', { variant: 'secondary', attrs: 'type="button" data-ri-reg-cal-today' })}
      ${tplBtn('Add event', { variant: 'primary', attrs: 'type="button" data-ri-reg-cal-add-manual' })}
      ${tplBtn(dsIcons.chevronLeft, { variant: 'secondary', attrs: 'type="button" aria-label="Previous month" data-ri-reg-cal-prev' })}
      ${tplBtn(dsIcons.chevronRight, { variant: 'secondary', attrs: 'type="button" aria-label="Next month" data-ri-reg-cal-next' })}
      ${month}
      ${year}
      ${tplCalSelectHost('window')}
      ${tplCalSelectHost('jurisdiction')}
      ${tplCalSelectHost('regulator')}
    `)}
    ${tplFilterChips(CATEGORY_FILTERS, 'ALL', 'data-ri-reg-cal-category')}
    <p class="ri-dash-c1-muted ri-reg-cal-status" data-ri-reg-cal-status role="status">${esc(connected ? 'Loading tenant calendar…' : demoRange)}</p>
    </section>
  <div class="ri-reg-calendar-page__layout" data-ri-reg-cal-month-layout>
    <section class="ri-dash-c1-panel ri-dash-c1-panel--cal ri-reg-calendar-page__cal-panel">
      <header class="ri-dash-c1-panel__head">
        <h2 class="ri-dash-c1-serif">Regulatory calendar</h2>
        <p class="ri-dash-c1-panel__sub">Integrated month and year views</p>
      </header>
      <div data-ri-reg-cal-month-host>${monthHtml}</div>
    </section>
    <aside class="ri-dash-c1-panel ri-reg-calendar-page__detail-panel">
      <header class="ri-dash-c1-panel__head">
        <h2 class="ri-dash-c1-serif">Selected date</h2>
      </header>
      <div data-ri-reg-cal-detail-host>${detailHtml}</div>
    </aside>
  </div>
  <div data-ri-reg-cal-list-host hidden></div>
  </div>`;
}

export function hydrateRegulatoryCalendarPage(doc = document) {
  doc.querySelectorAll('[data-ri-reg-calendar]').forEach((root) => {
    const state = getState();
    const ui = readUiState(root);
    const firstBind = root.dataset.riRegCalBound !== '1';
    if (ui.demo) {
      reloadDemoCalendar(root);
    }
    bindControls(root);
    if (ui.connected && firstBind) loadConnectedEvents(root);
    else paint(root);
  });
}