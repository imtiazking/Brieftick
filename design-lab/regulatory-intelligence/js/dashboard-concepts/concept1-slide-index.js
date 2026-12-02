/**
 * Lookup analytical chart slides for standalone widgets and carousel defaults.
 */
import {
  buildIntelCarouselSlides,
  buildGrcCarouselSlides,
  buildCoverageCarouselSlides,
} from './concept1-carousel-data.js';
import {
  buildHotspotsCarouselSlides,
  buildRiskMatrixCarouselSlides,
  buildEmergingCarouselSlides,
} from './concept1-row4-data.js';
import { renderConcept1Unavailable } from './concept1-charts.js';
import { telemetry } from '../platform/telemetry.js';

const SLIDE_BUILDERS = [
  { panelKey: 'intel', build: buildIntelCarouselSlides, label: 'Regulatory Intelligence' },
  { panelKey: 'grc', build: buildGrcCarouselSlides, label: 'Risk, Controls and Assurance' },
  { panelKey: 'coverage', build: buildCoverageCarouselSlides, label: 'Regulatory coverage' },
  { panelKey: 'hotspots', build: buildHotspotsCarouselSlides, label: 'Regulatory hotspots' },
  { panelKey: 'risk-matrix', build: buildRiskMatrixCarouselSlides, label: 'Risk heatmap' },
  { panelKey: 'emerging', build: buildEmergingCarouselSlides, label: 'Emerging regulatory themes' },
];

function fallbackSlides(panelKey, label, err) {
  telemetry.app('error', 'Concept 1 slide group render failed', {
    panelKey,
    message: err?.message || String(err),
  });
  return [
    {
      id: `${panelKey}-render-error`,
      title: label,
      sub: 'Widget render error',
      body: renderConcept1Unavailable({
        title: label,
        message: err?.message ? String(err.message).slice(0, 200) : 'Slide group could not be built for this tenant view.',
        demo: false,
      }),
      demo: false,
    },
  ];
}

export function buildConcept1SlideIndex(m) {
  const groups = [];
  const byId = new Map();
  for (const { panelKey, build, label } of SLIDE_BUILDERS) {
    let slides;
    try {
      slides = build(m);
    } catch (err) {
      slides = fallbackSlides(panelKey, label, err);
    }
    groups.push({ panelKey, slides });
    for (const s of slides) {
      byId.set(s.id, { ...s, panelKey });
    }
  }
  return { byId, groups };
}

export function getConcept1Slide(m, slideId) {
  return buildConcept1SlideIndex(m).byId.get(slideId) || null;
}