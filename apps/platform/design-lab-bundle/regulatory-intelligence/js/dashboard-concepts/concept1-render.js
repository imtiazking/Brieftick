import { esc } from './data.js';
import { timelineList, priorityActions, proposedWidgetNote } from './partials.js';
import {
  buildConcept1Kpis,
  concept1MonthlySeries,
  buildConcept1ObligationSegments,
  buildConcept1ExposureRows,
  formatConcept1Movement,
} from './concept1-metrics.js';
import { renderConcept1ComboChart, renderConcept1ObligationDoughnut, renderConcept1ExposureBars } from './concept1-charts.js';
import { renderConcept1MonthCalendar } from './concept1-calendar.js';

const PLATFORM_TAGLINE = 'Regulatory Intelligence — know what changed, understand what it means, prove what you did.';

export function concept1Header(m) {
  const freshness = m.connected
    ? `Data as of ${esc(m.dataAsOf)} · Connected staging`
    : `Data as of ${esc(m.dataAsOf)} · ${esc(m.scenarioLabel)} demonstration`;
  return `<header class="ri-dash-c1__header">
    <div class="ri-dash-c1__header-copy">
      <p class="ri-dash-c1__platform">Regulatory Intelligence Platform</p>
      <h1 class="ri-dash-c1__position ri-dash-c1-serif">Regulatory Position</h1>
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
      <p class="ri-dash-c1-kpi__value ri-dash-c1-serif">${esc(String(k.value))}</p>
      ${formatConcept1Movement(k.movement)}
    </article>`,
    )
    .join('');
  return `<section class="ri-dash-c1__row ri-dash-c1__row--kpi" aria-label="Key regulatory indicators">${items}</section>`;
}

export function concept1Row2(m) {
  const monthly = concept1MonthlySeries();
  const trendFootnote = monthly.sparse
    ? m.connected
      ? 'Sparse timestamps in range — bars and line show zero counts from catalogue (not illustrative filler).'
      : 'Demonstration scenario — counts derive from scenario catalogue dates only.'
    : m.connected
      ? ''
      : 'Demonstration scenario data — labelled for layout review.';

  const obligSegments = buildConcept1ObligationSegments(m);
  const obligFootnote =
    m.connected && obligSegments.every((s) => s.value === 0)
      ? 'Tenant obligation breakdown unavailable as zero counts — doughnut reflects API summary fields only.'
      : !m.connected
        ? 'Demonstration obligation portfolio — scenario-scoped counts.'
        : '';

  const exposureRows = buildConcept1ExposureRows(m);
  const exposureNote = m.connected
    ? 'Register counts below — composite regulatory exposure index not computed on operational dashboard.'
    : 'Demonstration register linkage counts — not a composite exposure score.';

  return `<div class="ri-dash-c1__row ri-dash-c1__row--analytics">
    <section class="ri-dash-c1-panel ri-dash-c1-panel--trend">
      <header class="ri-dash-c1-panel__head">
        <h2 class="ri-dash-c1-serif">Regulatory change trend</h2>
        <p class="ri-dash-c1-panel__sub">Six-month publication volume (bars) and regulatory change detections (line)</p>
      </header>
      ${renderConcept1ComboChart(monthly, {
        barLegend: 'Publications (catalogue dates)',
        lineLegend: 'Regulatory changes detected',
        footnote: trendFootnote,
      })}
    </section>
    <section class="ri-dash-c1-panel ri-dash-c1-panel--oblig">
      <header class="ri-dash-c1-panel__head">
        <h2 class="ri-dash-c1-serif">Obligation status</h2>
        <p class="ri-dash-c1-panel__sub">Portfolio distribution · centre total</p>
      </header>
      ${renderConcept1ObligationDoughnut(obligSegments, { footnote: obligFootnote })}
    </section>
    <section class="ri-dash-c1-panel ri-dash-c1-panel--exposure">
      <header class="ri-dash-c1-panel__head">
        <h2 class="ri-dash-c1-serif">Regulatory exposure</h2>
        <p class="ri-dash-c1-panel__sub">Operational register indicators</p>
      </header>
      ${proposedWidgetNote(m, 'regulatory-exposure')}
      ${renderConcept1ExposureBars(exposureRows, { footnote: exposureNote })}
    </section>
  </div>`;
}

export function concept1Row3(m) {
  return `<div class="ri-dash-c1__row ri-dash-c1__row--triple">
    <section class="ri-dash-c1-panel ri-dash-c1-panel--timeline">
      <header class="ri-dash-c1-panel__head">
        <h2 class="ri-dash-c1-serif">Regulatory activity timeline</h2>
        <p class="ri-dash-c1-panel__sub">Latest publications in scope</p>
      </header>
      <div class="ri-dash-c1-timeline">${timelineList(m)}</div>
    </section>
    <section class="ri-dash-c1-panel ri-dash-c1-panel--actions">
      <header class="ri-dash-c1-panel__head">
        <h2 class="ri-dash-c1-serif">Priority actions</h2>
        <p class="ri-dash-c1-panel__sub">Material changes, approvals and intake</p>
      </header>
      <div class="ri-dash-c1-actions">${priorityActions(m)}</div>
    </section>
    <section class="ri-dash-c1-panel ri-dash-c1-panel--cal">
      <header class="ri-dash-c1-panel__head">
        <h2 class="ri-dash-c1-serif">Regulatory calendar</h2>
        <p class="ri-dash-c1-panel__sub">Integrated monthly view</p>
      </header>
      ${renderConcept1MonthCalendar(m)}
    </section>
  </div>`;
}

export function concept1RowFeedCalendar() {
  return '';
}