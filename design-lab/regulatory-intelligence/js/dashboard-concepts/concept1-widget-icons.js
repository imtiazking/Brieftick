/**
 * Concept 1 Widget Library icons — semantic outline icons per widget.
 * Same stroke system as the sidebar (`nav-icons.js`); sidebar icons are reused where they fit.
 */
import { navIcon } from '../nav-icons.js';

const STROKE =
  'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"';

function icon(inner) {
  return `<svg ${STROKE} aria-hidden="true">${inner}</svg>`;
}

const LOCAL = {
  trendingUp: icon('<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>'),
  landmark: icon(
    '<path d="M3 22h18"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M12 2 20 7H4z"/>',
  ),
  chartPie: icon(
    '<path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z"/><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/>',
  ),
  calendarClock: icon(
    '<path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h5"/><path d="M17.5 17.5 16 16.3V14"/><circle cx="16" cy="16" r="6"/>',
  ),
  flame: icon(
    '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  ),
  progressBar: icon('<rect width="20" height="8" x="2" y="8" rx="4"/><path d="M6 12h7"/>'),
  layers: icon(
    '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  ),
  timeline: icon(
    '<path d="M6 3v2"/><circle cx="6" cy="7" r="2"/><path d="M6 9v6"/><circle cx="6" cy="17" r="2"/><path d="M6 19v2"/><path d="M11 7h9"/><path d="M11 17h6"/>',
  ),
  listChecks: icon('<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>'),
  clock: icon('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
  fileWarning: icon(
    '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M12 11v4"/><path d="M12 18h.01"/>',
  ),
  shield: icon(
    '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  ),
  circleProgress: icon('<path d="M21 12a9 9 0 1 1-6.22-8.56"/><path d="M12 7v5l3 3"/>'),
  eye: icon(
    '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
  ),
  searchX: icon('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="m8.5 8.5 5 5"/><path d="m13.5 8.5-5 5"/>'),
  wrench: icon(
    '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  ),
  paperclip: icon(
    '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  ),
  newspaper: icon(
    '<path d="M15 18h-5"/><path d="M18 14h-8"/><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2"/><rect width="8" height="4" x="10" y="6" rx="1"/>',
  ),
  scale: icon(
    '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
  ),
  target: icon('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>'),
};

const nav = (name) => () => navIcon(name);
const local = (name) => () => LOCAL[name];

const WIDGET_ICON = {
  'slide-reg-change-trend': local('trendingUp'),
  'slide-pub-by-regulator': local('landmark'),
  'slide-pub-by-type': nav('files'),
  'slide-obligation-status': local('chartPie'),
  'slide-obligation-trend': nav('activity'),
  'slide-consultation-deadlines': local('calendarClock'),
  'slide-impact-assessments': nav('clipboardList'),
  'slide-regulatory-exposure': nav('radar'),
  'panel-hotspots': local('flame'),
  'slide-obligation-implementation': local('progressBar'),
  'panel-emerging': local('layers'),
  'slide-watchlist-intel': local('eye'),
  'slide-regulatory-jurisdictions': nav('globe'),
  'panel-risk-matrix': nav('layoutGrid'),
  'slide-risk-distribution': local('shield'),
  'slide-control-effectiveness': nav('shieldCheck'),
  'slide-assurance-results': nav('badgeCheck'),
  'slide-assurance-coverage': nav('folderCheck'),
  'slide-assurance-gaps': local('searchX'),
  'slide-remediation-status': local('wrench'),
  'slide-remediation-progress': local('circleProgress'),
  'slide-risk-control-coverage': nav('link'),
  'slide-obligation-control-coverage': nav('gitCompareArrows'),
  'slide-evidence-coverage': local('paperclip'),
  'slide-policy-review-status': nav('bookOpen'),
  'panel-priority-actions': local('listChecks'),
  'panel-notifications': nav('bell'),
  'panel-reviews-approvals': nav('clipboardCheck'),
  'panel-timeline': local('timeline'),
  'panel-calendar': nav('calendarDays'),
  'slide-compliance-deadlines': local('clock'),
  'slide-material-changes': local('fileWarning'),
  'panel-intelligence': local('newspaper'),
  'panel-grc': local('scale'),
  'panel-coverage': local('target'),
};

/** Semantic icon for a widget key; null when the widget has no dedicated mapping. */
export function widgetLibraryIcon(key) {
  return WIDGET_ICON[key]?.() || null;
}
