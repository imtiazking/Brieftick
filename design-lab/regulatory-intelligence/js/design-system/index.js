/**
 * Shared RI / Risk & Controls design-system barrel.
 * Market Intelligence must not import from this module.
 * Approved dashboard Concept 1 primitives remain under ../dashboard-concepts/.
 */

export { isConcept1DashboardRoute } from '../dashboard-concepts/concept1-header-route.js';
export {
  renderOperationalConcept1Dashboard,
  DASHBOARD_CONCEPTS,
} from '../dashboard-concepts/index.js';

export { dsIcons } from './icons.js';
export { mountSelect } from './components/select.js';
export { mountDatePicker } from './components/date-picker.js';
export { mountShowcase } from './showcase-app.js';
export { mountTemplatesShowcase } from './templates-app.js';
export * from './ops-layouts.js';
