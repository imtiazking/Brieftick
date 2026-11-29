import { esc } from './data.js';
import {
  feedList,
  timelineList,
  priorityActions,
  calendarPanel,
  obligationStatusBars,
  proposedWidgetNote,
  secondaryMetrics,
} from './partials.js';
import {
  buildConcept1Kpis,
  concept1ChangeTrendSeries,
  concept1PublicationTrendSeries,
  formatConcept1Movement,
} from './concept1-metrics.js';

const PLATFORM_TAGLINE = 'Regulatory Intelligence — know what changed, understand what it means, prove what you did.';

export function concept1Header(m) {
  const freshness = m.connected
    ? `Data as of ${esc(m.dataAsOf)} · Connected staging`
    : `Data as of ${esc(m.dataAsOf)} · ${esc(m.scenarioLabel)} demonstration`;
  return `<header class="ri-dash-c1__header">
    <div class="ri-dash-c1__header-copy">
      <p class="ri-dash-c1__platform">Regulatory Intelligence Platform</p>
      <h1 class="ri-dash-c1__position">Regulatory Position</h1>
      <p class="ri-dash-c1__headline">${esc(m.headline)}</p>
      <p class="ri-dash-c1__tagline">${esc(PLATFORM_TAGLINE)}</p>
    </div>
    <div class="ri-dash-c1__header-actions">
      <p class="ri-dash-c1__freshness"><span class="ri-dash-c1__freshness-dot" aria-hidden="true"></span>${freshness}</p>
      <button type="button" class="ri-dash-c1__refresh ri-btn ri-btn--ghost" data-retry-view>Refresh</button>
    </div>
  </header>`;
}

export function concept1KpiRow(m) {
  const kpis = buildConcept1Kpis(m);
  const items = kpis
    .map(
      (k) => `<article class="ri-dash-c1-kpi__card ri-dash-c1-kpi__card--${esc(k.border)}">
      <div class="ri-dash-c1-kpi__icon-wrap">${k.icon}</div>
      <p class="ri-dash-c1-kpi__label">${esc(k.label)}</p>
      <p class="ri-dash-c1-kpi__value">${esc(String(k.value))}</p>
      ${formatConcept1Movement(k.movement)}
    </article>`,
    )
    .join('');
  return `<section class="ri-dash-c1__row ri-dash-c1__row--kpi" aria-label="Key regulatory indicators">${items}</section>`;
}

function renderTrendChart({ title, subtitle, series, accent = 'emerald', secondary = null, secondaryLabel = '' }) {
  const bars = series.days
    .map(
      (d) => `<div class="ri-dash-c1-chart__bar-wrap">
        <div class="ri-dash-c1-chart__bar ri-dash-c1-chart__bar--${accent}" style="--h:${Math.round((d.count / series.max) * 100)}%" title="${esc(d.iso)}: ${d.count}"></div>
        <span class="ri-dash-c1-chart__lbl">${esc(d.label)}</span>
      </div>`,
    )
    .join('');
  const secondaryHtml = secondary
    ? `<p class="ri-dash-c1-chart__legend">${esc(secondaryLabel)}</p><div class="ri-dash-c1-chart ri-dash-c1-chart--mini" role="img">${secondary.days
        .map(
          (d) => `<div class="ri-dash-c1-chart__bar-wrap">
        <div class="ri-dash-c1-chart__bar ri-dash-c1-chart__bar--teal" style="--h:${Math.round((d.count / secondary.max) * 100)}%"></div>
      </div>`,
        )
        .join('')}</div>`
    : '';
  return `<section class="ri-dash-c1-panel">
    <header class="ri-dash-c1-panel__head">
      <h2>${esc(title)}</h2>
      <p class="ri-dash-c1-panel__sub">${esc(subtitle)}</p>
    </header>
    <div class="ri-dash-c1-chart" role="img" aria-label="${esc(title)} — seven day series">${bars}</div>
    ${secondaryHtml}
  </section>`;
}

export function concept1Row2(m) {
  const pubSeries = concept1PublicationTrendSeries();
  const changeSeries = concept1ChangeTrendSeries();
  const changeSub = m.connected
    ? `${pubSeries.totalWeek} new publication date(s) this week · change detections by day (last 7 days)`
    : 'Change detections by day from scenario data (last 7 days)';

  return `<div class="ri-dash-c1__row ri-dash-c1__row--analytics">
    <div class="ri-dash-c1-panel-group">
      ${renderTrendChart({
        title: 'Regulatory change trend',
        subtitle: changeSub,
        series: changeSeries,
        accent: 'emerald',
        secondary: pubSeries,
        secondaryLabel: 'Publication cadence (catalogue dates, last 7 days)',
      })}
      ${!m.connected ? proposedWidgetNote(m, 'change-trend-chart') : ''}
    </div>
    <section class="ri-dash-c1-panel">
      <header class="ri-dash-c1-panel__head">
        <h2>Obligation status</h2>
        <p class="ri-dash-c1-panel__sub">Active implementation and overdue positions</p>
      </header>
      <div class="ri-dash-c1-oblig">${obligationStatusBars(m)}</div>
    </section>
    <section class="ri-dash-c1-panel ri-dash-c1-panel--exposure">
      <header class="ri-dash-c1-panel__head">
        <h2>Regulatory exposure</h2>
        <p class="ri-dash-c1-panel__sub">Operational registers in scope</p>
      </header>
      ${proposedWidgetNote(m, 'regulatory-exposure')}
      <div class="ri-dash-c1-exposure-metrics">${secondaryMetrics(m)}</div>
      <p class="ri-dash-c1-muted">Register counts below — composite exposure index not computed on operational dashboard.</p>
    </section>
  </div>`;
}

export function concept1Row3(m) {
  return `<div class="ri-dash-c1__row ri-dash-c1__row--split">
    <section class="ri-dash-c1-panel">
      <header class="ri-dash-c1-panel__head">
        <h2>Regulatory activity timeline</h2>
        <p class="ri-dash-c1-panel__sub">Latest publications in scope</p>
      </header>
      <div class="ri-dash-c1-timeline">${timelineList(m)}</div>
    </section>
    <section class="ri-dash-c1-panel">
      <header class="ri-dash-c1-panel__head">
        <h2>Priority actions</h2>
        <p class="ri-dash-c1-panel__sub">Material changes, approvals and intake</p>
      </header>
      <div class="ri-dash-c1-actions">${priorityActions(m)}</div>
    </section>
  </div>`;
}

export function concept1RowFeedCalendar(m) {
  return `<div class="ri-dash-c1__row ri-dash-c1__row--stack">
    <section class="ri-dash-c1-panel ri-dash-c1-panel--wide">
      <header class="ri-dash-c1-panel__head">
        <h2>Regulatory intelligence feed</h2>
        <p class="ri-dash-c1-panel__sub">High-signal publications and workflow state</p>
      </header>
      ${feedList(m, { className: 'ri-dash-c1-feed' })}
    </section>
    <section class="ri-dash-c1-panel ri-dash-c1-panel--cal">
      <header class="ri-dash-c1-panel__head">
        <h2>Regulatory calendar</h2>
        <p class="ri-dash-c1-panel__sub">Integrated preview widget · standalone route unchanged</p>
      </header>
      ${calendarPanel(m)}
    </section>
  </div>`;
}