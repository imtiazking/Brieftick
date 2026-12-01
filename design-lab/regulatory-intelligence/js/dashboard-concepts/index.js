import './concept1-carousel.js';
import './concept1-notifications-bell.js';
import './concept1-customize-chrome.js';
import './concept1-customize.js';
import { buildDashboardExplorationModel, buildOperationalDashboardModel } from './data.js';
import { esc } from './data.js';
import { layoutConcept1Operational, renderConceptLayout } from './layouts.js';
import { exploreBanner } from './partials.js';

export const DASHBOARD_CONCEPTS = [
  {
    id: 1,
    slug: '1',
    title: 'Premium Regulatory Command Centre',
    blurb: 'Premium Regulatory Command Centre — navy #0B1420, gold KPI rail, emerald analytics.',
  },
  {
    id: 2,
    slug: '2',
    title: 'Enterprise Minimalist',
    blurb: 'Linear-inspired clarity — compact metrics and activity feed.',
  },
  {
    id: 3,
    slug: '3',
    title: 'Regulatory Intelligence Terminal',
    blurb: 'Dense monitoring grid — feed, deadlines, and registers.',
  },
  {
    id: 4,
    slug: '4',
    title: 'Modern Enterprise GRC',
    blurb: 'Modular GRC cards — obligations, risk, reviews, deadlines.',
  },
  {
    id: 5,
    slug: '5',
    title: 'Executive Intelligence Dashboard',
    blurb: 'Board-level spacing — headline indicators and strategic actions.',
  },
];

export function renderDashboardConceptsIndex() {
  const cards = DASHBOARD_CONCEPTS.map(
    (c) => `<article class="ri-dash-compare-card">
      <h2><a href="#/dashboard-concepts/${c.slug}">Design ${c.id}</a> — ${esc(c.title)}</h2>
      <p>${esc(c.blurb)}</p>
      <a class="ri-btn ri-btn--ghost" href="#/dashboard-concepts/${c.slug}">Open full-screen preview</a>
    </article>`,
  ).join('');
  return `${exploreBanner('Dashboard design comparison', null)}
  <div class="ri-dash-compare">
    <header class="ri-dash-compare__intro">
      <h1>Phase 2 dashboard concepts</h1>
      <p class="ri-muted">Five isolated previews sharing the approved sidebar and header. Operational dashboard (approved Concept 1): <a href="#/dashboard">#/dashboard</a>.</p>
      <p class="ri-muted">Staging access only · not linked from navigation.</p>
    </header>
    <div class="ri-dash-compare__grid">${cards}</div>
  </div>`;
}

export function renderDashboardConcept(slug) {
  const id = Number(slug);
  if (!Number.isFinite(id) || id < 1 || id > 5) return renderDashboardConceptsIndex();
  const model = buildDashboardExplorationModel();
  return renderConceptLayout(id, model);
}

export function renderDashboardConceptsExplorer(routeRest) {
  const slug = routeRest?.[0];
  if (!slug) return renderDashboardConceptsIndex();
  return renderDashboardConcept(slug);
}

/** Approved Concept 1 as the operational Regulatory Intelligence dashboard. */
export function renderOperationalConcept1Dashboard() {
  const model = buildOperationalDashboardModel();
  return layoutConcept1Operational(model);
}