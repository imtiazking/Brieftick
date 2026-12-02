import { esc, formatDate } from '../components.js';

export function exploreBanner(conceptTitle, conceptId) {
  const back = conceptId
    ? `<a class="ri-dash-explore__back" href="#/dashboard-concepts">← All concepts</a>`
    : '';
  return `<div class="ri-dash-explore-banner" role="status">
    <div class="ri-dash-explore-banner__inner">
      <span class="ri-dash-explore-banner__tag">Phase 2 · Design exploration</span>
      <span class="ri-dash-explore-banner__title">${esc(conceptTitle || 'Dashboard concept comparison')}</span>
      <span class="ri-dash-explore-banner__note">Preview only — operational dashboard remains at <a href="#/dashboard">#/dashboard</a></span>
      ${back}
    </div>
  </div>`;
}

export function dataProvenance(m) {
  const mode = m.connected
    ? 'Connected staging · tenant-scoped operational metrics'
    : `Presentation scenario · ${esc(m.scenarioLabel)} (demonstration data)`;
  return `<p class="ri-dash-explore__provenance"><strong>Data as of ${esc(m.dataAsOf)}</strong> · ${mode}</p>`;
}

export function kpiCards(m, { className = 'ri-dash-kpi', compact = false } = {}) {
  const items = m.kpis
    .map(
      (k) => `<article class="${className}__item">
      <p class="${className}__label">${esc(k.label)}</p>
      <p class="${className}__value">${esc(String(k.value))}</p>
      ${k.hint ? `<p class="${className}__hint">${esc(k.hint)}</p>` : ''}
    </article>`,
    )
    .join('');
  return `<div class="${className}${compact ? ` ${className}--compact` : ''}">${items}</div>`;
}

export function feedList(m, { className = 'ri-dash-feed' } = {}) {
  if (!m.feed.length) return `<p class="ri-muted">No publications in current scope.</p>`;
  return `<ul class="${className}">
    ${m.feed
      .map(
        (p) => `<li class="${className}__row">
        <a href="#/publication/${esc(p.id)}"><strong>${esc(p.regulator)}</strong> — ${esc(p.title)}</a>
        <span class="${className}__meta">${esc(p.publishedDate || '—')}</span>
      </li>`,
      )
      .join('')}
  </ul>`;
}

export function timelineList(m) {
  if (!m.timeline.length) return `<p class="ri-muted">No timeline items.</p>`;
  return `<ol class="ri-dash-timeline">
    ${m.timeline
      .map(
        (t) => `<li>
        <time>${esc(t.date)}</time>
        <a href="${esc(t.href)}">${esc(t.title)}</a>
        <span>${esc(t.regulator)} · ${esc(String(t.meta))}</span>
      </li>`,
      )
      .join('')}
  </ol>`;
}

export function priorityActions(m) {
  if (!m.priorityActions.length) {
    return `<p class="ri-muted">No priority actions from current operational data.</p>`;
  }
  return `<ul class="ri-dash-actions">
    ${m.priorityActions
      .map((a) => `<li><a href="${esc(a.href)}">${esc(a.title)}</a><span>${esc(a.meta)}</span></li>`)
      .join('')}
  </ul>`;
}

export function calendarPanel(m) {
  if (!m.calendar.available) {
    return `<p class="ri-dash-explore__unavail"><strong>Regulatory calendar</strong> — ${esc(m.calendar.reason)} <span class="ri-dash-explore__future">(proposed: connect tenant calendar API)</span></p>`;
  }
  return `<ul class="ri-dash-cal">
    ${m.calendar.events
      .map((e) => `<li><a href="${esc(typeof e.href === 'string' ? e.href : `#/calendar`)}">${esc(formatDate(e.date))} — ${esc(e.title)}</a></li>`)
      .join('')}
  </ul>`;
}

export function obligationStatusBars(m) {
  if (m.connected && m.tenantSummary) {
    const rows = [
      { label: 'Overdue obligations', value: m.tenantSummary.obligationsOverdue ?? 0, tone: 'danger' },
      { label: 'Open findings', value: m.tenantSummary.findingsOpen ?? 0, tone: 'warn' },
      { label: 'Impacts in review', value: m.tenantSummary.impactsInReview ?? 0, tone: 'progress' },
    ];
    const max = Math.max(1, ...rows.map((r) => r.value));
    return `<div class="ri-dash-bars">${rows
      .map(
        (r) => `<div class="ri-dash-bars__row ri-dash-bars__row--${r.tone}">
        <span>${esc(r.label)}</span>
        <span class="ri-dash-bars__track"><i style="width:${Math.round((r.value / max) * 100)}%"></i></span>
        <strong>${esc(String(r.value))}</strong>
      </div>`,
      )
      .join('')}</div>`;
  }
  const rows = [
    { label: 'Open obligations', value: m.stats.openObligations || 0, tone: 'progress' },
    { label: 'Overdue', value: m.stats.oblOverdue || 0, tone: 'danger' },
    { label: 'Upcoming deadlines', value: m.stats.upcomingDeadlines || 0, tone: 'warn' },
  ];
  const max = Math.max(1, ...rows.map((r) => r.value));
  return `<div class="ri-dash-bars">${rows
    .map(
      (r) => `<div class="ri-dash-bars__row ri-dash-bars__row--${r.tone}">
      <span>${esc(r.label)}</span>
      <span class="ri-dash-bars__track"><i style="width:${Math.round((r.value / max) * 100)}%"></i></span>
      <strong>${esc(String(r.value))}</strong>
    </div>`,
    )
    .join('')}</div>`;
}

export function proposedWidgetNote(m, widgetId) {
  if (m.connected) return '';
  const w = m.proposedWidgets.find((x) => x.id === widgetId);
  if (!w) return '';
  return `<p class="ri-dash-explore__future" title="${esc(w.reason)}">Proposed enhancement: ${esc(w.label)}</p>`;
}

export function secondaryMetrics(m) {
  return `<ul class="ri-dash-secondary">
    ${m.secondary.map((k) => `<li><span>${esc(k.label)}</span><strong>${esc(String(k.value))}</strong></li>`).join('')}
  </ul>`;
}