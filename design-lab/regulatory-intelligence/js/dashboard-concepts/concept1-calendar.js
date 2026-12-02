import { esc, formatDate } from '../components.js';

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

function eventsForMonth(events, ym) {
  const prefix = `${ym}-`;
  return (events || []).filter((e) => String(e.date || '').startsWith(prefix));
}

function eventsByDay(events) {
  const byDay = new Map();
  for (const e of events) {
    const d = Number(String(e.date).slice(8, 10));
    if (!Number.isFinite(d)) continue;
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d).push(e);
  }
  return byDay;
}

function renderCalendarDetail(selectedIso, dayEvents) {
  if (!selectedIso) {
    return `<div class="ri-dash-c1-cal__detail" data-c1-cal-detail role="status">Select a day to view regulatory events.</div>`;
  }
  if (!dayEvents.length) {
    return `<div class="ri-dash-c1-cal__detail" data-c1-cal-detail role="status">${esc(formatDate(selectedIso))} — no events in the current calendar window.</div>`;
  }
  const items = dayEvents
    .map(
      (e) =>
        `<li><a href="${esc(typeof e.href === 'string' ? e.href : '#/calendar')}"><span class="ri-dash-c1-cal__kind">${esc(e.kind || 'Event')}</span> ${esc(e.title)}</a></li>`,
    )
    .join('');
  return `<div class="ri-dash-c1-cal__detail" data-c1-cal-detail role="region" aria-label="Events on ${esc(formatDate(selectedIso))}">
    <p class="ri-dash-c1-cal__detail-date">${esc(formatDate(selectedIso))}</p>
    <ul class="ri-dash-c1-cal__events">${items}</ul>
  </div>`;
}

function renderCalendarGrid(ym, events, { todayIso, selectedIso }) {
  const { daysInMonth, startDow } = monthMeta(ym);
  const byDay = eventsByDay(events);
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
    const titles = ev.map((e) => esc(e.title)).join('; ');
    const classes = [
      'ri-dash-c1-cal__cell',
      todayDay === d ? 'ri-dash-c1-cal__cell--today' : '',
      has ? 'ri-dash-c1-cal__cell--event' : '',
      selectedDay === d ? 'ri-dash-c1-cal__cell--selected' : '',
    ]
      .filter(Boolean)
      .join(' ');
    cells.push(
      `<button type="button" class="${classes}" data-c1-cal-day="${iso}" aria-pressed="${selectedDay === d ? 'true' : 'false'}" title="${titles}"${has ? ` aria-label="${d}, ${ev.length} event(s)"` : ` aria-label="${d}"`}>
        <em>${d}</em>${has ? `<i aria-hidden="true"></i>` : ''}
      </button>`,
    );
  }
  return `<div class="ri-dash-c1-cal__grid" data-c1-cal-grid>${head}${cells.join('')}</div>`;
}

function shiftYm(ym, delta) {
  const { y, mo } = ymParts(ym);
  const d = new Date(Date.UTC(y, mo - 1 + delta, 1));
  const ny = d.getUTCFullYear();
  const nm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${ny}-${nm}`;
}

/** Embed serialised calendar events beside the widget for hydration after workspace repaints. */
export function embedConcept1CalendarPayload(events) {
  if (!events?.length) return '';
  return `<script type="application/json" data-c1-cal-payload>${JSON.stringify(events)}</script>`;
}

export function renderConcept1MonthCalendar(m) {
  const refIso = m.dataAsOfIso || new Date().toISOString().slice(0, 10);
  const ym = refIso.slice(0, 7);
  const events = m.calendar?.available ? m.calendar.events || [] : [];
  const monthEvents = eventsForMonth(events, ym);
  const { monthLabel } = monthMeta(ym);
  const selectedIso = refIso;
  const dayEvents = events.filter((e) => e.date === selectedIso);

  const unavailable = !m.calendar?.available
    ? `<p class="ri-dash-c1-demo-tag">${esc(
        m.operational || m.suppressDemo
          ? m.calendar?.reason ||
              'Tenant calendar data loads after an authorised connected session. No fabricated deadline events.'
          : `Demonstration layout only — ${m.calendar?.reason || 'calendar unavailable on this dashboard in connected mode'}. No fabricated deadline events.`,
      )}</p>`
    : m.connected
      ? `<p class="ri-dash-c1-cal__foot ri-dash-c1-demo-tag">Same tenant data as <a href="#/calendar">Regulatory Calendar</a> (90-day operational window).</p>`
      : '';

  const empty = m.calendar?.available && !events.length
    ? `<p class="ri-dash-c1-demo-tag">${esc(m.calendar.emptyReason || 'No events in the current calendar window.')}</p>`
    : '';

  const payload = m.calendar?.available ? embedConcept1CalendarPayload(events) : '';

  return `${payload}<div class="ri-dash-c1-cal" data-c1-cal-root role="application" aria-label="Regulatory calendar ${esc(monthLabel)}" data-c1-cal-ym="${esc(ym)}" data-c1-cal-selected="${esc(selectedIso)}" data-c1-cal-today="${esc(refIso)}">
    <div class="ri-dash-c1-cal__head">
      <button type="button" class="ri-dash-c1-cal__nav" data-c1-cal-prev aria-label="Previous month">‹</button>
      <p class="ri-dash-c1-cal__month ri-dash-c1-serif" data-c1-cal-month-label>${esc(monthLabel)}</p>
      <button type="button" class="ri-dash-c1-cal__nav" data-c1-cal-next aria-label="Next month">›</button>
    </div>
    ${renderCalendarGrid(ym, monthEvents, { todayIso: refIso, selectedIso })}
    ${renderCalendarDetail(selectedIso, dayEvents)}
    ${empty}
    ${unavailable}
  </div>`;
}

function repaintCalendarRoot(root, events) {
  const ym = root.dataset.c1CalYm || new Date().toISOString().slice(0, 7);
  const selectedIso = root.dataset.c1CalSelected || '';
  const todayIso = root.dataset.c1CalToday || '';
  const monthEvents = eventsForMonth(events, ym);
  const { monthLabel } = monthMeta(ym);
  const monthLabelEl = root.querySelector('[data-c1-cal-month-label]');
  if (monthLabelEl) monthLabelEl.textContent = monthLabel;
  const gridHost = root.querySelector('[data-c1-cal-grid]')?.parentElement || root;
  const oldGrid = root.querySelector('[data-c1-cal-grid]');
  if (oldGrid) {
    oldGrid.outerHTML = renderCalendarGrid(ym, monthEvents, { todayIso, selectedIso });
  }
  const dayEvents = selectedIso ? events.filter((e) => e.date === selectedIso) : [];
  const detail = root.querySelector('[data-c1-cal-detail]');
  if (detail) {
    detail.outerHTML = renderCalendarDetail(selectedIso, dayEvents);
  } else {
    gridHost.insertAdjacentHTML('beforeend', renderCalendarDetail(selectedIso, dayEvents));
  }
}

function readCalendarEventsFromRoot(root) {
  try {
    const prev = root.previousElementSibling;
    const script = prev?.matches?.('[data-c1-cal-payload]')
      ? prev
      : root.parentElement?.querySelector('[data-c1-cal-payload]');
    const raw = script?.textContent;
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function hydrateConcept1DashboardCalendar(doc = document) {
  doc.querySelectorAll('[data-c1-cal-root]').forEach((root) => {
    if (root.dataset.c1CalBound === '1') return;
    root.dataset.c1CalBound = '1';
    const payloadHost = root.parentElement || root;
    const events = readCalendarEventsFromRoot(payloadHost);

    const setSelected = (iso) => {
      root.dataset.c1CalSelected = iso || '';
      repaintCalendarRoot(root, events);
    };

    root.addEventListener('click', (ev) => {
      const prev = ev.target.closest('[data-c1-cal-prev]');
      const next = ev.target.closest('[data-c1-cal-next]');
      const dayBtn = ev.target.closest('[data-c1-cal-day]');
      if (prev) {
        root.dataset.c1CalYm = shiftYm(root.dataset.c1CalYm, -1);
        repaintCalendarRoot(root, events);
        return;
      }
      if (next) {
        root.dataset.c1CalYm = shiftYm(root.dataset.c1CalYm, 1);
        repaintCalendarRoot(root, events);
        return;
      }
      if (dayBtn) {
        const iso = dayBtn.getAttribute('data-c1-cal-day');
        setSelected(iso);
      }
    });

    root.addEventListener('keydown', (ev) => {
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      const step = ev.key === 'ArrowLeft' ? -1 : 1;
      root.dataset.c1CalYm = shiftYm(root.dataset.c1CalYm, step);
      repaintCalendarRoot(root, events);
    });
  });
}