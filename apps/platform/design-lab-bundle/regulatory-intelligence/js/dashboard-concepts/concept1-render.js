import { esc } from './data.js';
import { timelineList, priorityActions } from './partials.js';
import { buildConcept1Kpis, formatConcept1Movement } from './concept1-metrics.js';
import { renderConcept1MonthCalendar } from './concept1-calendar.js';
import {
  buildIntelCarouselSlides,
  buildGrcCarouselSlides,
  buildCoverageCarouselSlides,
  renderConcept1Carousel,
} from './concept1-carousel-data.js';
import {
  buildHotspotsCarouselSlides,
  buildRiskMatrixCarouselSlides,
  buildEmergingCarouselSlides,
} from './concept1-row4-data.js';
import { defaultConcept1Layout } from './concept1-widget-catalog.js';
import { readConcept1LayoutPrefs } from './concept1-layout-prefs.js';
import { renderConcept1Workspace } from './concept1-workspace.js';
import { runConcept1WidgetRender } from './concept1-widget-render-guard.js';
const PLATFORM_TAGLINE = 'Regulatory Intelligence — know what changed, understand what it means, prove what you did.';

export function concept1Header(m) {
  const freshness = m.connected
    ? `Data as of ${esc(m.dataAsOf)} · Connected staging`
    : m.operational || m.suppressDemo
      ? 'Authorised tenant data required · demonstration fixtures hidden'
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
  const block = runConcept1WidgetRender('kpi-journey', 'Regulatory compliance journey', () => {
    const kpis = buildConcept1Kpis(m);
    const recJson = m.kpiReconciliation ? JSON.stringify(m.kpiReconciliation) : '';
    const recBlock = recJson
      ? `<script type="application/json" data-kpi-reconciliation hidden>${recJson}</script>`
      : '';
    const items = kpis
      .map((k) => {
        const unavail = k.unavailable ? ' aria-label="Data unavailable for this scope"' : '';
        const title = k.unavailable ? ' title="Data unavailable for this scope"' : '';
        return `<a class="ri-dash-c1-kpi__card ri-dash-c1-kpi__card--${esc(k.border)}" href="${esc(k.href)}" data-c1-kpi="${esc(k.key)}"${title}${unavail}>
      <div class="ri-dash-c1-kpi__icon-wrap">${k.icon}</div>
      <p class="ri-dash-c1-kpi__label">${esc(k.label)}</p>
      <p class="ri-dash-c1-kpi__value ri-dash-c1-serif">${esc(String(k.value))}</p>
      ${formatConcept1Movement(k.movement)}
    </a>`;
      })
      .join('');
    return {
      html: `${recBlock}<section class="ri-dash-c1__row ri-dash-c1__row--kpi ri-dash-c1__row--journey" aria-label="Regulatory compliance journey" data-c1-kpi-journey>${items}</section>`,
      ariaLabel: 'Regulatory compliance journey',
    };
  });
  return block.html;
}

export function concept1CustomizeShell(m) {
  const layout = readConcept1LayoutPrefs() || defaultConcept1Layout();
  const workspace = runConcept1WidgetRender('workspace', 'Customisable intelligence workspace', () => ({
    html: renderConcept1Workspace(m, layout),
    ariaLabel: 'Customisable intelligence workspace',
  }));
  return `<div class="ri-dash-c1__customize-root" data-c1-customize-root>
    <div class="ri-dash-c1__customize-body" data-c1-customize-body>
      <div data-c1-workspace-host>${workspace.html}</div>
    </div>
  </div>`;
}

export function concept1Row2(m) {
  const intelSlides = buildIntelCarouselSlides(m);
  const grcSlides = buildGrcCarouselSlides(m);
  const coverageSlides = buildCoverageCarouselSlides(m);

  return `<div class="ri-dash-c1__row ri-dash-c1__row--analytics">
    <section class="ri-dash-c1-panel ri-dash-c1-panel--trend">
      <header class="ri-dash-c1-panel__head">
        <h2 class="ri-dash-c1-serif">Regulatory Intelligence</h2>
        <p class="ri-dash-c1-panel__sub" data-c1-panel-sub>${esc(intelSlides[0].sub)}</p>
      </header>
      ${renderConcept1Carousel('intel', intelSlides)}
    </section>
    <section class="ri-dash-c1-panel ri-dash-c1-panel--oblig">
      <header class="ri-dash-c1-panel__head">
        <h2 class="ri-dash-c1-serif">Risk, Controls and Assurance</h2>
        <p class="ri-dash-c1-panel__sub" data-c1-panel-sub>${esc(grcSlides[0].sub)}</p>
      </header>
      ${renderConcept1Carousel('grc', grcSlides)}
    </section>
    <section class="ri-dash-c1-panel ri-dash-c1-panel--exposure">
      <header class="ri-dash-c1-panel__head">
        <h2 class="ri-dash-c1-serif">Regulatory coverage</h2>
        <p class="ri-dash-c1-panel__sub" data-c1-panel-sub>${esc(coverageSlides[0].sub)}</p>
      </header>
      ${renderConcept1Carousel('coverage', coverageSlides)}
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

export function concept1Row4(m) {
  const hotspotSlides = buildHotspotsCarouselSlides(m);
  const riskSlides = buildRiskMatrixCarouselSlides(m);
  const emergingSlides = buildEmergingCarouselSlides(m);

  return `<div class="ri-dash-c1__row ri-dash-c1__row--intel">
    <section class="ri-dash-c1-panel ri-dash-c1-panel--hotspots">
      <header class="ri-dash-c1-panel__head">
        <h2 class="ri-dash-c1-serif">Regulatory hotspots</h2>
        <p class="ri-dash-c1-panel__sub" data-c1-panel-sub>${esc(hotspotSlides[0].sub)}</p>
      </header>
      ${renderConcept1Carousel('hotspots', hotspotSlides)}
    </section>
    <section class="ri-dash-c1-panel ri-dash-c1-panel--risk-matrix">
      <header class="ri-dash-c1-panel__head">
        <h2 class="ri-dash-c1-serif" data-c1-panel-title>${esc(riskSlides[0]?.title || 'Risk heatmap')}</h2>
        <p class="ri-dash-c1-panel__sub" data-c1-panel-sub>${esc(riskSlides[0].sub)}</p>
      </header>
      ${renderConcept1Carousel('risk-matrix', riskSlides)}
    </section>
    <section class="ri-dash-c1-panel ri-dash-c1-panel--emerging">
      <header class="ri-dash-c1-panel__head">
        <h2 class="ri-dash-c1-serif">Emerging regulatory themes</h2>
        <p class="ri-dash-c1-panel__sub" data-c1-panel-sub>${esc(emergingSlides[0].sub)}</p>
      </header>
      ${renderConcept1Carousel('emerging', emergingSlides)}
    </section>
  </div>`;
}

export function concept1RowFeedCalendar() {
  return '';
}