/**
 * Concept 1 customisable workspace — renders widgets from saved layout.
 */
import { esc } from './data.js';
import { timelineList, priorityActions } from './partials.js';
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
import { catalogWidgetByKey } from './concept1-widget-catalog.js';
import { getConcept1Slide } from './concept1-slide-index.js';
import { runConcept1WidgetRender } from './concept1-widget-render-guard.js';
import { getState } from '../store.js';
import { buildNotifications } from '../workflow-helpers.js';
import { getConnectedNotifications } from '../platform/connected-notifications.js';
import { isConnectedBackendActive } from '../platform/connected-mode.js';

const PANEL_META = {
  intelligence: { title: 'Regulatory Intelligence', class: 'trend' },
  grc: { title: 'Risk, Controls and Assurance', class: 'oblig' },
  coverage: { title: 'Regulatory coverage', class: 'exposure' },
  timeline: { title: 'Regulatory activity timeline', sub: 'Latest publications in scope', class: 'timeline' },
  'priority-actions': { title: 'Priority actions', sub: 'Material changes, approvals and intake', class: 'actions' },
  calendar: { title: 'Regulatory calendar', sub: 'Integrated monthly view', class: 'cal' },
  hotspots: { title: 'Regulatory hotspots', class: 'hotspots' },
  'risk-matrix': { title: 'Risk heatmap', class: 'risk-matrix' },
  emerging: { title: 'Emerging regulatory themes', class: 'emerging' },
  notifications: { title: 'Notifications', sub: 'Recent updates for your organisation', class: 'notify-feed' },
  'reviews-approvals': { title: 'Reviews and approvals', sub: 'Pending human review', class: 'reviews' },
};

function panelSlides(m, panelType) {
  switch (panelType) {
    case 'intelligence':
      return buildIntelCarouselSlides(m);
    case 'grc':
      return buildGrcCarouselSlides(m);
    case 'coverage':
      return buildCoverageCarouselSlides(m);
    case 'hotspots':
      return buildHotspotsCarouselSlides(m);
    case 'risk-matrix':
      return buildRiskMatrixCarouselSlides(m);
    case 'emerging':
      return buildEmergingCarouselSlides(m);
    default:
      return null;
  }
}

function renderNotificationsBody(m) {
  const st = getState();
  const items = isConnectedBackendActive(st)
    ? getConnectedNotifications(st).slice(0, 6)
    : buildNotifications(st, st.scenarioId).slice(0, 6);
  if (!items.length) return '<p class="ri-muted">No notifications in your current view.</p>';
  return `<ul class="ri-dash-c1-notify-list">${items
    .map(
      (n) => `<li class="ri-dash-c1-notify-list__row">
      <a href="${esc(n.href || '#/notifications')}">${esc(n.title || n.message || 'Notification')}</a>
      <span class="ri-muted">${esc(n.createdAt?.slice(0, 10) || '')}</span>
    </li>`,
    )
    .join('')}</ul>`;
}

function renderReviewsBody(m) {
  const pending = m.pendingApprovals || [];
  if (!pending.length) return '<p class="ri-muted">No pending approvals in the current dashboard scope.</p>';
  return `<ul class="ri-dash-c1-reviews-list">${pending
    .slice(0, 6)
    .map(
      (p) =>
        `<li><a href="${esc(p.href || '#/assessments')}">${esc(p.title || p.entityType || 'Review')}</a> — <span class="ri-muted">${esc(p.status || 'Pending')}</span></li>`,
    )
    .join('')}</ul>`;
}

function carouselBlock(m, panelType, carouselKey) {
  const slides = panelSlides(m, panelType) || [];
  const initialSub = slides[0]?.sub;
  const initialTitle = slides[0]?.title;
  const inner = slides.length ? renderConcept1Carousel(carouselKey, slides) : '<p class="ri-muted">No charts available in this scope.</p>';
  return { slides, initialSub, initialTitle, inner };
}

function renderPanelWidget(m, panelType, itemId) {
  let meta = PANEL_META[panelType];
  if (!meta) return { html: '', ariaLabel: panelType };
  const carouselKeys = {
    intelligence: 'intel',
    grc: 'grc',
    coverage: 'coverage',
    hotspots: 'hotspots',
    'risk-matrix': 'risk-matrix',
    emerging: 'emerging',
  };
  let body = '';
  let initialSub = meta.sub;
  if (carouselKeys[panelType]) {
    const block = carouselBlock(m, panelType, carouselKeys[panelType]);
    body = block.inner;
    initialSub = block.initialSub || meta.sub;
    if (panelType === 'risk-matrix' && block.initialTitle) {
      meta = { ...meta, title: block.initialTitle };
    }
  } else if (panelType === 'timeline') {
    body = `<div class="ri-dash-c1-timeline">${timelineList(m)}</div>`;
  } else if (panelType === 'priority-actions') {
    body = `<div class="ri-dash-c1-actions">${priorityActions(m)}</div>`;
  } else if (panelType === 'calendar') {
    body = renderConcept1MonthCalendar(m);
  } else if (panelType === 'notifications') {
    body = renderNotificationsBody(m);
  } else if (panelType === 'reviews-approvals') {
    body = renderReviewsBody(m);
  }
  const panelTitleAttr = panelType === 'risk-matrix' ? ' data-c1-panel-title' : '';
  const html = `<section class="ri-dash-c1-panel ri-dash-c1-panel--${esc(meta.class)}" data-c1-panel-item="${esc(itemId)}">
    <header class="ri-dash-c1-panel__head">
      <h2 class="ri-dash-c1-serif"${panelTitleAttr}>${esc(meta.title)}</h2>
      ${initialSub ? `<p class="ri-dash-c1-panel__sub" data-c1-panel-sub>${esc(initialSub)}</p>` : ''}
    </header>
    ${body}
  </section>`;
  return { html, ariaLabel: meta.title };
}

function renderSlideWidget(m, slideId, itemId) {
  const slide = getConcept1Slide(m, slideId);
  if (!slide) {
    return {
      html: '<section class="ri-dash-c1-panel"><p class="ri-muted">Chart unavailable in this scope.</p></section>',
      ariaLabel: slideId,
    };
  }
  const html = `<section class="ri-dash-c1-panel ri-dash-c1-panel--chart" data-c1-panel-item="${esc(itemId)}">
    <header class="ri-dash-c1-panel__head">
      <h2 class="ri-dash-c1-serif">${esc(slide.title)}</h2>
      <p class="ri-dash-c1-panel__sub" data-c1-panel-sub>${esc(slide.sub)}</p>
    </header>
    ${renderConcept1Carousel(`slide-${itemId}`, [slide])}
  </section>`;
  return { html, ariaLabel: slide.title };
}

export function renderConcept1WorkspaceItem(m, item) {
  const cat = catalogWidgetByKey(item.widgetKey);
  if (!cat) return null;
  const label = cat.label || item.widgetKey;
  if (cat.kind === 'panel' && cat.panelType) {
    return runConcept1WidgetRender(item.widgetKey, label, () => renderPanelWidget(m, cat.panelType, item.id));
  }
  if (cat.slideId) {
    return runConcept1WidgetRender(item.widgetKey, label, () => renderSlideWidget(m, cat.slideId, item.id));
  }
  return null;
}

export function renderConcept1Workspace(m, layout, { editing = false } = {}) {
  const items = [...layout.items].sort((a, b) => a.row - b.row || a.col - b.col);
  const cells = items
    .map((item) => {
      const rendered = renderConcept1WorkspaceItem(m, item);
      if (!rendered) return '';
      const colSpan = Math.min(12, Math.max(3, item.colSpan || 4));
      const rowSpan = Math.min(3, Math.max(1, item.rowSpan || 1));
      const col = Math.min(12 - colSpan + 1, Math.max(1, item.col || 1));
      const minH = rowSpan * 200 + (rowSpan - 1) * 14;
      const style = `grid-column: ${col} / span ${colSpan}; --c1-item-min-h: ${minH}px;`;
      const chrome = editing
        ? `<div class="ri-dash-c1-grid__chrome" data-c1-grid-chrome>
        <span class="ri-dash-c1-grid__handle" data-c1-drag-handle draggable="true" role="button" tabindex="0" aria-label="Drag ${esc(rendered.ariaLabel)}">⠿</span>
        <button type="button" class="ri-dash-c1-grid__remove" data-c1-remove-widget aria-label="Remove ${esc(rendered.ariaLabel)}">×</button>
        <span class="ri-dash-c1-grid__chrome-spacer" aria-hidden="true"></span>
        <button type="button" class="ri-dash-c1-grid__resize" data-c1-resize-widget aria-label="Resize width ${esc(rendered.ariaLabel)}">↔</button>
        <button type="button" class="ri-dash-c1-grid__resize ri-dash-c1-grid__resize--row" data-c1-resize-row aria-label="Resize height ${esc(rendered.ariaLabel)}">↕</button>
      </div>`
        : '';
      return `<div class="ri-dash-c1-grid__item" data-c1-layout-id="${esc(item.id)}" data-c1-widget-key="${esc(item.widgetKey)}" data-c1-col="${col}" data-c1-span="${colSpan}" data-c1-rows="${rowSpan}" style="${style}" tabindex="${editing ? '0' : '-1'}">
        ${chrome}
        ${rendered.html}
      </div>`;
    })
    .join('');
  return `<section class="ri-dash-c1__workspace" data-c1-workspace aria-label="Customisable intelligence workspace">
    <div class="ri-dash-c1-grid${editing ? ' ri-dash-c1-grid--edit' : ''}" data-c1-grid data-c1-grid-masonry="1">${cells}</div>
  </section>`;
}

export function newWidgetInstanceId(prefix = 'w') {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}