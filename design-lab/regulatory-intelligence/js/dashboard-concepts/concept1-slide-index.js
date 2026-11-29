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

export function buildConcept1SlideIndex(m) {
  const groups = [
    { panelKey: 'intel', slides: buildIntelCarouselSlides(m) },
    { panelKey: 'grc', slides: buildGrcCarouselSlides(m) },
    { panelKey: 'coverage', slides: buildCoverageCarouselSlides(m) },
    { panelKey: 'hotspots', slides: buildHotspotsCarouselSlides(m) },
    { panelKey: 'risk-matrix', slides: buildRiskMatrixCarouselSlides(m) },
    { panelKey: 'emerging', slides: buildEmergingCarouselSlides(m) },
  ];
  const byId = new Map();
  for (const g of groups) {
    for (const s of g.slides) {
      byId.set(s.id, { ...s, panelKey: g.panelKey });
    }
  }
  return { byId, groups };
}

export function getConcept1Slide(m, slideId) {
  return buildConcept1SlideIndex(m).byId.get(slideId) || null;
}