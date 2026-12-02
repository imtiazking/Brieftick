/**
 * Concept 1 widget catalogue — metadata for library and layout (no parallel analytics).
 */
import { navIcon } from '../nav-icons.js';
import { widgetLibraryIcon } from './concept1-widget-icons.js';

export const WIDGET_CATEGORIES = [
  {
    id: 'regulatory-intelligence',
    label: 'Regulatory Intelligence',
    widgets: [
      { key: 'slide-reg-change-trend', slideId: 'reg-change-trend', label: 'Regulatory Change Trend', desc: 'Publications and change detections' },
      { key: 'slide-pub-by-regulator', slideId: 'pub-by-regulator', label: 'Publications by Regulator', desc: 'In-scope catalogue split' },
      { key: 'slide-pub-by-type', slideId: 'pub-by-type', label: 'Publications by Type', desc: 'Document type distribution' },
      { key: 'slide-obligation-status', slideId: 'obligation-status', label: 'Obligation Status', desc: 'Portfolio status split' },
      { key: 'slide-obligation-trend', slideId: 'obligation-trend', label: 'Obligation Trend', desc: 'Monthly obligation volume' },
      { key: 'slide-consultation-deadlines', slideId: 'consultation-deadlines', label: 'Consultation Deadlines', desc: 'Consultation timing' },
      { key: 'slide-impact-assessments', slideId: 'impact-assessments', label: 'Impact Assessments', desc: 'Pipeline and approvals' },
      { key: 'slide-regulatory-exposure', slideId: 'regulatory-exposure', label: 'Regulatory Activity Indicators', desc: 'Register activity counts' },
      { key: 'panel-hotspots', kind: 'panel', panelType: 'hotspots', label: 'Regulatory Hotspots', desc: 'Attention areas carousel' },
      { key: 'slide-obligation-implementation', slideId: 'obligation-implementation', label: 'Regulatory Implementation Progress', desc: 'Obligation implementation' },
      { key: 'panel-emerging', kind: 'panel', panelType: 'emerging', label: 'Emerging Regulatory Themes', desc: 'Horizon intelligence carousel' },
      { key: 'slide-watchlist-intel', slideId: 'watchlist-intel', label: 'Watchlist Intelligence', desc: 'Watchlist matches' },
      { key: 'slide-regulatory-jurisdictions', slideId: 'regulatory-jurisdictions', label: 'Regulatory Jurisdictions', desc: 'Activity by jurisdiction' },
    ],
  },
  {
    id: 'risk-controls',
    label: 'Risk & Controls',
    widgets: [
      { key: 'panel-risk-matrix', kind: 'panel', panelType: 'risk-matrix', label: 'Risk Heatmap', desc: 'Risk analytics carousel' },
      { key: 'slide-risk-distribution', slideId: 'risk-distribution', label: 'Risk Distribution', desc: 'Severity breakdown' },
      { key: 'slide-control-effectiveness', slideId: 'control-effectiveness', label: 'Control Effectiveness', desc: 'Control testing outcomes' },
      { key: 'slide-assurance-results', slideId: 'assurance-results', label: 'Assurance Results', desc: 'Review outcomes' },
      { key: 'slide-assurance-coverage', slideId: 'assurance-coverage', label: 'Assurance Coverage', desc: 'Coverage register' },
      { key: 'slide-assurance-gaps', slideId: 'assurance-gaps', label: 'Assurance Gaps', desc: 'Assessments and failed tests' },
      { key: 'slide-remediation-status', slideId: 'remediation-status', label: 'Remediation Status', desc: 'Remediation pipeline' },
      { key: 'slide-remediation-progress', slideId: 'remediation-progress', label: 'Remediation Progress', desc: 'Remediation progress view' },
      { key: 'slide-risk-control-coverage', slideId: 'risk-control-coverage', label: 'Risk-to-Control Coverage', desc: 'Linkage coverage' },
      { key: 'slide-obligation-control-coverage', slideId: 'obligation-control-coverage', label: 'Obligation-to-Control Coverage', desc: 'Control mapping' },
      { key: 'slide-evidence-coverage', slideId: 'evidence-coverage', label: 'Evidence Coverage', desc: 'Evidence linkage' },
      { key: 'slide-policy-review-status', slideId: 'policy-review-status', label: 'Policy Review Status', desc: 'Policy review states' },
    ],
  },
  {
    id: 'operational',
    label: 'Operational Intelligence',
    widgets: [
      { key: 'panel-priority-actions', kind: 'panel', panelType: 'priority-actions', label: 'Priority Actions', desc: 'Material work queue' },
      { key: 'panel-notifications', kind: 'panel', panelType: 'notifications', label: 'Notifications', desc: 'Recent tenant notifications' },
      { key: 'panel-reviews-approvals', kind: 'panel', panelType: 'reviews-approvals', label: 'Reviews & Approvals', desc: 'Pending approvals' },
      { key: 'panel-timeline', kind: 'panel', panelType: 'timeline', label: 'Regulatory Activity Timeline', desc: 'Latest publications' },
      { key: 'panel-calendar', kind: 'panel', panelType: 'calendar', label: 'Regulatory Calendar', desc: 'Monthly calendar view' },
      { key: 'slide-compliance-deadlines', slideId: 'compliance-deadlines', label: 'Compliance Deadlines', desc: 'Deadline horizon' },
      { key: 'slide-material-changes', slideId: 'material-changes', label: 'Material Regulatory Changes', desc: 'Material change queue' },
      { key: 'panel-intelligence', kind: 'panel', panelType: 'intelligence', label: 'Regulatory Intelligence', desc: 'Full intelligence carousel panel' },
      { key: 'panel-grc', kind: 'panel', panelType: 'grc', label: 'Risk, Controls & Assurance', desc: 'GRC carousel panel' },
      { key: 'panel-coverage', kind: 'panel', panelType: 'coverage', label: 'Regulatory Coverage', desc: 'Coverage carousel panel' },
    ],
  },
];

const PANEL_ICON = {
  intelligence: 'files',
  grc: 'shieldAlert',
  coverage: 'globe',
  timeline: 'rss',
  'priority-actions': 'listFilter',
  calendar: 'calendarDays',
  hotspots: 'radar',
  'risk-matrix': 'shieldAlert',
  emerging: 'bookmark',
  notifications: 'circleAlert',
  'reviews-approvals': 'clipboardCheck',
};

export function catalogWidgetByKey(key) {
  for (const cat of WIDGET_CATEGORIES) {
    const hit = cat.widgets.find((w) => w.key === key);
    if (hit) return { ...hit, category: cat.id, categoryLabel: cat.label };
  }
  return null;
}

export function catalogIcon(widget) {
  const semantic = widgetLibraryIcon(widget.key);
  if (semantic) return semantic;
  if (widget.kind === 'panel' && widget.panelType) {
    const ic = PANEL_ICON[widget.panelType] || 'layoutDashboard';
    return navIcon(ic);
  }
  return navIcon('chartColumn');
}

/** Default dashboard matches approved row 2–4 arrangement. */
export function defaultConcept1Layout() {
  return {
    version: 2,
    items: [
      { id: 'w-intel', widgetKey: 'panel-intelligence', col: 1, row: 1, colSpan: 4, rowSpan: 1 },
      { id: 'w-grc', widgetKey: 'panel-grc', col: 5, row: 1, colSpan: 4, rowSpan: 1 },
      { id: 'w-cov', widgetKey: 'panel-coverage', col: 9, row: 1, colSpan: 4, rowSpan: 1 },
      { id: 'w-timeline', widgetKey: 'panel-timeline', col: 1, row: 2, colSpan: 4, rowSpan: 1 },
      { id: 'w-actions', widgetKey: 'panel-priority-actions', col: 5, row: 2, colSpan: 4, rowSpan: 1 },
      { id: 'w-cal', widgetKey: 'panel-calendar', col: 9, row: 2, colSpan: 4, rowSpan: 1 },
      { id: 'w-hot', widgetKey: 'panel-hotspots', col: 1, row: 3, colSpan: 4, rowSpan: 1 },
      { id: 'w-risk', widgetKey: 'panel-risk-matrix', col: 5, row: 3, colSpan: 4, rowSpan: 1 },
      { id: 'w-em', widgetKey: 'panel-emerging', col: 9, row: 3, colSpan: 4, rowSpan: 1 },
    ],
  };
}

export function panelTypeToCarouselKey(panelType) {
  const map = {
    intelligence: 'intel',
    grc: 'grc',
    coverage: 'coverage',
    hotspots: 'hotspots',
    'risk-matrix': 'risk-matrix',
    emerging: 'emerging',
  };
  return map[panelType] || null;
}

export function uniquePanelKeys(layout) {
  return new Set(
    layout.items
      .map((it) => catalogWidgetByKey(it.widgetKey))
      .filter((w) => w?.kind === 'panel' && w.panelType)
      .map((w) => w.key),
  );
}