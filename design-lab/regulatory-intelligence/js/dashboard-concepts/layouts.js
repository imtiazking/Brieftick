import { esc } from './data.js';
import {
  exploreBanner,
  dataProvenance,
  kpiCards,
  feedList,
  timelineList,
  priorityActions,
  calendarPanel,
  obligationStatusBars,
  proposedWidgetNote,
  secondaryMetrics,
} from './partials.js';

function shell(conceptId, title, body) {
  return `${exploreBanner(title, conceptId)}
  <div class="ri-dash-explore ri-dash-concept ri-dash-concept--${conceptId}" data-dash-concept="${conceptId}">${body}</div>`;
}

export function layoutConcept1(m) {
  const body = `
    <header class="ri-dash-c1__hero">
      <p class="ri-dash-c1__eyebrow">REGULATORY POSITION</p>
      <h1 class="ri-dash-c1__title">${esc(m.headline)}</h1>
      ${dataProvenance(m)}
    </header>
    ${kpiCards(m, { className: 'ri-dash-c1-kpi' })}
    <div class="ri-dash-c1__grid">
      <section class="ri-dash-c1-panel">
        <h2>Regulatory change trend</h2>
        <p class="ri-muted">Publication cadence from catalogue (counts, not a live trend API).</p>
        <div class="ri-dash-c1-spark">
          <span style="--h: ${Math.min(100, (m.stats.publishedThisWeek || 0) * 20)}%"></span>
          <span style="--h: ${Math.min(100, (m.stats.newWeek || m.stats.publishedThisWeek || 0) * 15)}%"></span>
          <span style="--h: ${Math.min(100, (m.materialOpenCount || 0) * 25)}%"></span>
          <span style="--h: ${Math.min(100, (m.catalogueCount || m.feed.length) / 4)}%"></span>
        </div>
        <p class="ri-muted">This week · material open · catalogue</p>
        ${proposedWidgetNote(m, 'change-trend-chart')}
      </section>
      <section class="ri-dash-c1-panel">
        <h2>Obligation status</h2>
        ${obligationStatusBars(m)}
      </section>
      <section class="ri-dash-c1-panel ri-dash-c1-panel--gold">
        <h2>Regulatory exposure</h2>
        ${proposedWidgetNote(m, 'regulatory-exposure')}
        ${secondaryMetrics(m)}
      </section>
    </div>
    <div class="ri-dash-c1__split">
      <section class="ri-dash-c1-panel">
        <h2>Regulatory activity timeline</h2>
        ${timelineList(m)}
      </section>
      <section class="ri-dash-c1-panel">
        <h2>Priority actions</h2>
        ${priorityActions(m)}
      </section>
    </div>
    <section class="ri-dash-c1-panel">
      <h2>Regulatory intelligence feed</h2>
      ${feedList(m, { className: 'ri-dash-c1-feed' })}
    </section>
    <section class="ri-dash-c1-panel ri-dash-c1-panel--cal">
      <h2>Regulatory calendar</h2>
      ${calendarPanel(m)}
    </section>`;
  return shell(1, 'Concept 1 — Premium Regulatory Command Centre', body);
}

export function layoutConcept2(m) {
  const body = `
    <header class="ri-dash-c2__head">
      <h1>${esc(m.headline)}</h1>
      ${dataProvenance(m)}
    </header>
  <div class="ri-dash-c2__metrics">
    ${m.kpis.map((k) => `<p><span>${esc(k.label)}</span><strong>${esc(String(k.value))}</strong></p>`).join('')}
  </div>
  <div class="ri-dash-c2__layout">
    <section class="ri-dash-c2-main">
      <h2>Regulatory activity</h2>
      ${feedList(m, { className: 'ri-dash-c2-feed' })}
    </section>
    <aside class="ri-dash-c2-aside">
      <section>
        <h2>Priority actions</h2>
        ${priorityActions(m)}
      </section>
      <section>
        <h2>Obligations &amp; risk</h2>
        ${obligationStatusBars(m)}
      </section>
      <section>
        <h2>Calendar</h2>
        ${calendarPanel(m)}
      </section>
    </aside>
  </div>`;
  return shell(2, 'Concept 2 — Enterprise Minimalist', body);
}

export function layoutConcept3(m) {
  const body = `
    <header class="ri-dash-c3__strip">
      <h1>${esc(m.headline)}</h1>
      ${dataProvenance(m)}
      <div class="ri-dash-c3-kpi">${m.kpis.map((k) => `<span>${esc(k.label)} <b>${esc(String(k.value))}</b></span>`).join('')}</div>
    </header>
    <div class="ri-dash-c3__grid">
      <section class="ri-dash-c3-panel ri-dash-c3-panel--feed">
        <h2>Regulatory intelligence feed</h2>
        ${feedList(m, { className: 'ri-dash-c3-feed' })}
      </section>
      <section class="ri-dash-c3-panel">
        <h2>Latest publications</h2>
        ${feedList(m, { className: 'ri-dash-c3-pubs' })}
      </section>
      <section class="ri-dash-c3-panel">
        <h2>Change monitoring</h2>
        <p>Material changes open: <strong>${esc(String(m.materialOpenCount))}</strong></p>
        ${timelineList(m)}
      </section>
      <section class="ri-dash-c3-panel">
        <h2>Deadlines &amp; calendar</h2>
        ${calendarPanel(m)}
      </section>
      <section class="ri-dash-c3-panel">
        <h2>Priority findings &amp; obligations</h2>
        ${priorityActions(m)}
        ${obligationStatusBars(m)}
      </section>
      <section class="ri-dash-c3-panel">
        <h2>Secondary registers</h2>
        ${secondaryMetrics(m)}
      </section>
    </div>`;
  return shell(3, 'Concept 3 — Regulatory Intelligence Terminal', body);
}

export function layoutConcept4(m) {
  const body = `
    <header class="ri-dash-c4__head">
      <h1>Regulatory &amp; compliance overview</h1>
      <p class="ri-dash-c4__sub">${esc(m.headline)}</p>
      ${dataProvenance(m)}
    </header>
    <div class="ri-dash-c4__cards">
      ${m.kpis
        .map(
          (k) => `<article class="ri-dash-c4-card">
        <h3>${esc(k.label)}</h3>
        <p class="ri-dash-c4-card__val">${esc(String(k.value))}</p>
        <p class="ri-dash-c4-card__hint">${esc(k.hint || '')}</p>
      </article>`,
        )
        .join('')}
    </div>
    <div class="ri-dash-c4__grid">
      <section class="ri-dash-c4-card ri-dash-c4-card--wide">
        <h3>Obligation completion</h3>
        ${obligationStatusBars(m)}
      </section>
      <section class="ri-dash-c4-card">
        <h3>Risk &amp; controls</h3>
        ${secondaryMetrics(m)}
      </section>
      <section class="ri-dash-c4-card">
        <h3>Changes requiring assessment</h3>
        <p>Material open: <strong>${esc(String(m.materialOpenCount))}</strong></p>
        ${priorityActions(m)}
      </section>
      <section class="ri-dash-c4-card">
        <h3>Reviews &amp; approvals</h3>
        ${m.pendingApprovals.length ? `<p>${m.pendingApprovals.length} pending (connected)</p>` : '<p class="ri-muted">See priority actions</p>'}
      </section>
      <section class="ri-dash-c4-card">
        <h3>Upcoming deadlines</h3>
        ${calendarPanel(m)}
      </section>
      <section class="ri-dash-c4-card ri-dash-c4-card--wide">
        <h3>Regulatory feed</h3>
        ${feedList(m, { className: 'ri-dash-c4-feed' })}
      </section>
    </div>`;
  return shell(4, 'Concept 4 — Modern Enterprise GRC', body);
}

export function layoutConcept5(m) {
  const readBlock = m.forgeniqRead
    ? `<blockquote class="ri-dash-c5__quote">${esc(m.forgeniqRead.summary)}</blockquote>
       <p class="ri-muted">FORGENIQ Read · ${m.forgeniqRead.confidence}% confidence (demo)</p>`
    : proposedWidgetNote(m, 'executive-narrative');
  const body = `
    <header class="ri-dash-c5__hero">
      <p class="ri-dash-c5__eyebrow">Executive regulatory position</p>
      <h1>${esc(m.headline)}</h1>
      ${dataProvenance(m)}
    </header>
    <div class="ri-dash-c5__headline-metrics">${m.kpis
      .slice(0, 4)
      .map((k) => `<div><span>${esc(k.label)}</span><strong>${esc(String(k.value))}</strong></div>`)
      .join('')}</div>
    <div class="ri-dash-c5__grid">
      <section class="ri-dash-c5-panel ri-dash-c5-panel--accent">
        <h2>Regulatory exposure summary</h2>
        ${proposedWidgetNote(m, 'regulatory-exposure')}
        ${secondaryMetrics(m)}
      </section>
      <section class="ri-dash-c5-panel">
        <h2>Emerging regulatory developments</h2>
        ${feedList(m, { className: 'ri-dash-c5-feed' })}
      </section>
      <section class="ri-dash-c5-panel">
        <h2>Obligation &amp; risk position</h2>
        ${obligationStatusBars(m)}
      </section>
      <section class="ri-dash-c5-panel">
        <h2>Strategic priority actions</h2>
        ${priorityActions(m)}
      </section>
      <section class="ri-dash-c5-panel ri-dash-c5-panel--wide">
        <h2>Executive intelligence summary</h2>
        ${readBlock}
      </section>
      <section class="ri-dash-c5-panel">
        <h2>Material deadlines</h2>
        ${calendarPanel(m)}
      </section>
      <section class="ri-dash-c5-panel ri-dash-c5-panel--wide">
        <h2>Activity summary</h2>
        ${timelineList(m)}
      </section>
    </div>`;
  return shell(5, 'Concept 5 — Executive Intelligence Dashboard', body);
}

const LAYOUTS = [null, layoutConcept1, layoutConcept2, layoutConcept3, layoutConcept4, layoutConcept5];

export function renderConceptLayout(id, model) {
  const fn = LAYOUTS[id];
  if (!fn) return '';
  return fn(model);
}