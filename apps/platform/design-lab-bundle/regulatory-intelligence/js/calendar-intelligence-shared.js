/**
 * Shared regulatory calendar intelligence — dashboard widget and #/calendar page.
 * Single selection key, category tones, filters, grouping, and date-role labels.
 */
import { esc, formatDate, badge } from './components.js';
import { calendarEventHref } from './platform/connected-calendar.js';
import {
  renderManualEventActions,
  calendarEventMetaLine,
  manualEventIdFromCalendarId,
} from './platform/calendar-manual-events.js';

export const CALENDAR_SELECTED_ISO_KEY = 'ri-reg-cal-selected-iso';

export const CALENDAR_CATEGORY_FILTERS = [
  { id: 'ALL', label: 'All events' },
  { id: 'publication', label: 'Publications' },
  { id: 'change', label: 'Regulatory changes' },
  { id: 'news', label: 'Regulatory news' },
  { id: 'consultation', label: 'Consultations' },
  { id: 'enforcement', label: 'Enforcement' },
  { id: 'effective', label: 'Effective dates' },
  { id: 'deadline', label: 'Compliance deadlines' },
  { id: 'watchlist', label: 'Watchlist alerts' },
  { id: 'internal', label: 'Internal compliance' },
  { id: 'manual', label: 'Manual events' },
  { id: 'note', label: 'Notes' },
  { id: 'reminder', label: 'Reminders' },
];

/** Compact subset for dashboard widget toolbar */
export const CALENDAR_DASHBOARD_FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'publication', label: 'Publications' },
  { id: 'consultation', label: 'Consultations' },
  { id: 'deadline', label: 'Deadlines' },
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'manual', label: 'Manual' },
];

const KIND_TO_FILTER = {
  publication: 'publication',
  consultation: 'consultation',
  effective: 'effective',
  implementation: 'deadline',
  assessment: 'internal',
  action: 'deadline',
  policy: 'change',
  enforcement: 'enforcement',
  watchlist: 'watchlist',
  manual: 'manual',
  note: 'note',
  reminder: 'reminder',
  news: 'news',
  change: 'change',
};

/** CSS modifier on day cell indicator dots */
export const TONE_CLASS = {
  publication: 'ri-cal-tone--emerald',
  change: 'ri-cal-tone--orange',
  consultation: 'ri-cal-tone--blue',
  enforcement: 'ri-cal-tone--red',
  effective: 'ri-cal-tone--gold',
  deadline: 'ri-cal-tone--gold',
  watchlist: 'ri-cal-tone--orange',
  internal: 'ri-cal-tone--muted',
  manual: 'ri-cal-tone--purple',
  note: 'ri-cal-tone--purple',
  reminder: 'ri-cal-tone--purple',
  news: 'ri-cal-tone--blue',
  overdue: 'ri-cal-tone--red',
};

export function readPersistedCalendarSelection(fallback = '') {
  try {
    const v = sessionStorage.getItem(CALENDAR_SELECTED_ISO_KEY);
    return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : fallback;
  } catch {
    return fallback;
  }
}

export function writePersistedCalendarSelection(iso) {
  if (!iso) return;
  try {
    sessionStorage.setItem(CALENDAR_SELECTED_ISO_KEY, iso);
  } catch {
    /* ignore */
  }
}

export function calendarFilterIdForEvent(e) {
  if (e?.overdue) return 'deadline';
  const manualKind = e?.entryKind || e?.entry_kind;
  if (manualKind === 'note') return 'note';
  if (manualKind === 'reminder') return 'reminder';
  const kind = String(e?.kind || '').toLowerCase();
  if (kind === 'manual') return 'manual';
  return KIND_TO_FILTER[kind] || kind || 'manual';
}

export function calendarToneForEvent(e) {
  const fid = calendarFilterIdForEvent(e);
  if (e?.overdue) return TONE_CLASS.overdue;
  return TONE_CLASS[fid] || TONE_CLASS.internal;
}

export function filterEventsByCategory(events, categoryId = 'ALL') {
  if (!categoryId || categoryId === 'ALL') return events || [];
  return (events || []).filter((e) => calendarFilterIdForEvent(e) === categoryId);
}

export function dateRoleLabel(e) {
  const role = e?.dateRole || e?.date_kind || e?.dateKind;
  if (role) return String(role);
  const kind = String(e?.kind || '').toLowerCase();
  if (kind === 'publication') {
    if (e?.ingestionOnly || e?.detectedAt) return 'Newly detected (ingestion date)';
    return 'Official publication date';
  }
  if (kind === 'consultation') return 'Consultation closing date';
  if (kind === 'effective') return 'Regulatory effective date';
  if (kind === 'implementation' || kind === 'action' || kind === 'assessment') return 'Compliance deadline';
  if (e?.eventSource === 'manual' || kind === 'manual') return 'User-created event date';
  return 'Scheduled date';
}

export function enrichCalendarEvent(e) {
  const kind = String(e?.kind || 'event');
  const eventSource =
    e?.eventSource ||
    (String(e?.id || '').startsWith('CAL-M-') || kind === 'manual' || kind === 'note' || kind === 'reminder'
      ? 'manual'
      : 'derived');
  const manualEventId = e.manualEventId || manualEventIdFromCalendarId(e.id) || undefined;
  return {
    ...e,
    manualEventId,
    href: typeof e.href === 'string' ? e.href : calendarEventHref(e),
    kindLabel: e.kindLabel || kindLabel(kind, e),
    eventSource,
    editable: e.editable ?? eventSource === 'manual',
    filterId: calendarFilterIdForEvent({ ...e, kind }),
    toneClass: calendarToneForEvent({ ...e, kind }),
    dateRole: dateRoleLabel(e),
  };
}

function kindLabel(kind, e) {
  const k = String(kind || '').toLowerCase();
  const map = {
    publication: 'New publication',
    consultation: 'Consultation',
    effective: 'Effective date',
    implementation: 'Obligation deadline',
    assessment: 'Impact assessment',
    action: 'Remediation / action',
    policy: 'Policy / change',
    enforcement: 'Enforcement',
    watchlist: 'Watchlist alert',
    manual: 'Manual event',
    note: 'Note',
    reminder: 'Reminder',
    news: 'Regulatory news',
    change: 'Regulatory change',
  };
  if (e?.entryKind === 'note' || e?.entry_kind === 'note') return 'Note';
  if (e?.entryKind === 'reminder' || e?.entry_kind === 'reminder') return 'Reminder';
  return map[k] || kind || 'Event';
}

export function groupDayEvents(events) {
  const groups = {
    developments: [],
    deadlines: [],
    notes: [],
  };
  for (const raw of events || []) {
    const e = enrichCalendarEvent(raw);
    const fid = e.filterId;
    const kind = String(e.kind || '').toLowerCase();
    if (
      fid === 'note' ||
      fid === 'reminder' ||
      fid === 'manual' ||
      e.eventSource === 'manual' ||
      e.entryKind === 'note' ||
      e.entryKind === 'reminder' ||
      e.entryKind === 'event' ||
      kind === 'manual' ||
      kind === 'note' ||
      kind === 'reminder'
    ) {
      groups.notes.push(e);
    } else if (
      ['deadline', 'effective', 'internal', 'consultation'].includes(fid) ||
      ['implementation', 'assessment', 'action', 'effective'].includes(String(e.kind))
    ) {
      groups.deadlines.push(e);
    } else {
      groups.developments.push(e);
    }
  }
  return groups;
}

function renderEventRow(e, { compact = false, demo = false } = {}) {
  const uat = e.dataProvenance === 'uat_authorised' ? ` ${badge('Authorised UAT', 'info')}` : '';
  const reg = e.regulator ? `<span class="ri-reg-cal-detail__reg">${esc(e.regulator)}</span>` : '';
  const st = e.status ? `<span class="ri-dash-c1-muted"> · ${esc(String(e.status))}</span>` : '';
  const meta = calendarEventMetaLine(e);
  const role = `<span class="ri-cal-date-role">${esc(e.dateRole)}</span>`;
  const tone = `<span class="ri-cal-item-tone ${esc(e.toneClass)}" aria-hidden="true"></span>`;
  if (compact) {
    const actions =
      e.eventSource === 'manual' && e.editable ? `<span class="ri-cal-compact-item__actions">${renderManualEventActions(e)}</span>` : '';
    return `<li class="ri-cal-compact-item" data-cal-detail-item>${tone}<a href="${esc(e.href)}">${esc(e.title)}</a> <span class="ri-dash-c1-muted">${esc(e.kindLabel)}</span>${actions}</li>`;
  }
  return `<li class="ri-cal-detail-item" data-cal-detail-item>
    ${tone}
    <a class="ri-ds-link ri-ds-link--title" href="${esc(e.href)}">${esc(e.title)}</a>
    <span class="ri-reg-cal-detail__meta">${esc(e.kindLabel)}${st}${uat}${reg} ${meta}<br/>${role}</span>
    ${renderManualEventActions(e)}
  </li>`;
}

export function renderGroupedDayDetail(selectedIso, events, { demo = false, compact = false, viewAllHref = '#/calendar' } = {}) {
  if (!selectedIso) {
    return `<div class="ri-reg-cal-detail ri-reg-cal-detail--empty" data-c1-cal-detail role="status">
      <p class="ri-dash-c1-muted">Select a date to view regulatory developments, deadlines and manual entries.</p>
    </div>`;
  }
  const groups = groupDayEvents(events);
  const total = (events || []).length;
  if (!total) {
    return `<div class="ri-reg-cal-detail ri-reg-cal-detail--empty" data-c1-cal-detail role="region">
      <header class="ri-reg-cal-detail__head ri-reg-cal-detail__head--add">
        <h3 class="ri-dash-c1-serif ri-reg-cal-detail__heading">${esc(formatDate(selectedIso))}</h3>
        <button type="button" class="ri-cal-add-btn" data-ri-cal-add-menu aria-haspopup="menu" aria-expanded="false">+ Add</button>
      </header>
      <p class="ri-dash-c1-muted">No events on this date. Use <strong>+ Add</strong> to create a note, event or reminder.</p>
      ${demo ? '<p class="ri-reg-cal-popover__demo">Demonstration data · not operational</p>' : ''}
    </div>`;
  }
  const section = (title, items) => {
    if (!items.length) return '';
    return `<section class="ri-cal-detail-group">
      <h4 class="ri-cal-detail-group__title">${esc(title)}</h4>
      <ul class="ri-dash-c1-cal__events ri-reg-cal-detail__list">${items.map((e) => renderEventRow(e, { compact, demo })).join('')}</ul>
    </section>`;
  };
  const viewAll =
    total > 12 && !compact
      ? `<p class="ri-cal-view-all"><a class="ri-ds-link" href="${esc(viewAllHref)}?date=${esc(selectedIso)}">View all events on ${esc(formatDate(selectedIso))}</a></p>`
      : '';
  return `<div class="ri-reg-cal-detail" data-c1-cal-detail role="region" aria-label="Events on ${esc(formatDate(selectedIso))}">
    <header class="ri-reg-cal-detail__head ri-reg-cal-detail__head--add">
      <h3 class="ri-dash-c1-serif ri-reg-cal-detail__heading">${esc(formatDate(selectedIso))}</h3>
      <button type="button" class="ri-cal-add-btn" data-ri-cal-add-menu aria-haspopup="menu" aria-expanded="false">+ Add</button>
      <p class="ri-dash-c1-muted ri-cal-detail-summary">${total} item${total === 1 ? '' : 's'} across regulatory and compliance planning categories.</p>
    </header>
    ${section('Regulatory developments', groups.developments)}
    ${section('Deadlines and compliance activities', groups.deadlines)}
    ${section('Notes and events', groups.notes)}
    ${viewAll}
    ${demo ? '<p class="ri-reg-cal-popover__demo">Demonstration data · not operational</p>' : ''}
  </div>`;
}

export function cellIndicatorHtml(ev, maxDots = 3) {
  const tones = [];
  for (const e of ev) {
    const t = calendarToneForEvent(e);
    if (!tones.includes(t)) tones.push(t);
  }
  const dots = tones.slice(0, maxDots).map((t) => `<i class="${esc(t)}" aria-hidden="true"></i>`).join('');
  const count = ev.length > 1 ? `<span class="ri-cal-cell-count" aria-hidden="true">${ev.length}</span>` : '';
  return `${dots}${count}`;
}

export function renderHoverPreviewList(dayEvents, { compact = true } = {}) {
  const max = 5;
  const slice = (dayEvents || []).slice(0, max);
  if (!slice.length) return '<p class="ri-dash-c1-muted">No scheduled activity.</p>';
  const extra = dayEvents.length > max ? `<p class="ri-reg-cal-more">+${dayEvents.length - max} more</p>` : '';
  return `${slice
    .map((e) => {
      const en = enrichCalendarEvent(e);
      return `<div class="ri-reg-cal-hover-row"><span class="ri-cal-item-tone ${esc(en.toneClass)}"></span><strong>${esc(en.title)}</strong><span class="ri-dash-c1-muted">${esc(en.kindLabel)}</span></div>`;
    })
    .join('')}${extra}`;
}