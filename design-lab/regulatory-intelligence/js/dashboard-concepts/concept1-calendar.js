import { esc, formatDate } from '../components.js';

export function renderConcept1MonthCalendar(m) {
  const refIso = m.dataAsOfIso || '2026-10-07';
  const [y, mo, day] = refIso.split('-').map(Number);
  const first = new Date(Date.UTC(y, mo - 1, 1));
  const monthLabel = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const daysInMonth = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const startDow = (first.getUTCDay() + 6) % 7;
  const events = m.calendar?.available ? m.calendar.events || [] : [];
  const byDay = new Map();
  events.forEach((e) => {
    const d = Number(String(e.date).slice(8, 10));
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d).push(e);
  });

  const head = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    .map((d) => `<span class="ri-dash-c1-cal__dow">${d}</span>`)
    .join('');
  const cells = [];
  for (let i = 0; i < startDow; i += 1) cells.push('<span class="ri-dash-c1-cal__cell ri-dash-c1-cal__cell--pad" aria-hidden="true"></span>');
  for (let d = 1; d <= daysInMonth; d += 1) {
    const ev = byDay.get(d) || [];
    const today = d === day;
    const has = ev.length > 0;
    const titles = ev.map((e) => esc(e.title)).join('; ');
    cells.push(`<span class="ri-dash-c1-cal__cell${today ? ' ri-dash-c1-cal__cell--today' : ''}${has ? ' ri-dash-c1-cal__cell--event' : ''}" title="${titles}">
      <em>${d}</em>${has ? `<i aria-hidden="true"></i>` : ''}
    </span>`);
  }

  const list =
    events.length > 0
      ? `<ul class="ri-dash-c1-cal__events">${events
          .slice(0, 5)
          .map((e) => `<li><a href="${esc(typeof e.href === 'string' ? e.href : '#/calendar')}">${esc(formatDate(e.date))} — ${esc(e.title)}</a></li>`)
          .join('')}</ul>`
      : '';

  const unavailable = !m.calendar?.available
    ? `<p class="ri-dash-c1-demo-tag">${esc(
        m.operational || m.suppressDemo
          ? m.calendar?.reason ||
              'Tenant calendar data loads after an authorised connected session. No fabricated deadline events.'
          : `Demonstration layout only — ${m.calendar?.reason || 'calendar unavailable on this dashboard in connected mode'}. No fabricated deadline events.`,
      )}</p>`
    : m.connected
      ? `<p class="ri-dash-c1-demo-tag">Connected calendar widget — not a substitute for the full Regulatory Calendar page.</p>`
      : '';

  return `<div class="ri-dash-c1-cal" role="group" aria-label="Regulatory calendar ${esc(monthLabel)}">
    <p class="ri-dash-c1-cal__month ri-dash-c1-serif">${esc(monthLabel)}</p>
    <div class="ri-dash-c1-cal__grid">${head}${cells.join('')}</div>
    ${list}
    ${unavailable}
  </div>`;
}