import { viewErrorBoundary, viewPageNotFound } from './error-views.js';
import { perfMark, perfMeasure } from './platform/performance.js';
import { telemetry } from './platform/telemetry.js';
import { getState } from './store.js';
import {
  connectivityGateAllowsRoute,
  renderConnectivityAccessGate,
  shouldBlockLabViewsForConnectivity,
} from './platform/connectivity-gate.js';

/** Must match top-level segments handled in views.js */
const KNOWN_TOP_LEVEL = new Set([
  'dashboard',
  'dashboard-concepts',
  'demo',
  'ingestion',
  'governance',
  'ai-governance',
  'ai-operations',
  'ai-execution',
  'ai-analysis',
  'ai-model',
  'ai-use-case',
  'ai-config',
  'assurance',
  'intake',
  'triage',
  'work',
  'work-queue',
  'my-tasks',
  'notifications',
  'feed',
  'horizon',
  'library',
  'publication',
  'changes',
  'version',
  'applicability',
  'change',
  'assessments',
  'assessment',
  'obligations',
  'obligation',
  'risks',
  'risk',
  'controls',
  'control',
  'policies',
  'policy',
  'issues',
  'actions',
  'action',
  'evidence',
  'calendar',
  'reports',
  'board',
  'audit',
  'admin',
  'approval',
  'attestation',
  'exception',
  'control-test',
  'findings',
  'finding',
  'management-attestation',
  'assurance-pack',
  'board-pack',
  'source-document',
  'landscape',
  'legislation',
  'tpr',
  'basel',
  'ask-ri',
]);

/** PERF-003 — cache the views chunk after first navigation. */
let viewsModulePromise = null;

function loadViewsModule() {
  if (!viewsModulePromise) {
    viewsModulePromise = import('./views.js');
  }
  return viewsModulePromise;
}

export function isKnownRoute(route) {
  const path = route.replace(/^\//, '').split('/').filter(Boolean)[0] || 'dashboard';
  return KNOWN_TOP_LEVEL.has(path);
}

/**
 * PERF-003/004 — async so the shell can mount before the views chunk evaluates.
 * @param {string} route
 * @returns {Promise<string>}
 */
export async function renderViewSafe(route) {
  const ref = `view-${route.replace(/\W/g, '-')}`;
  perfMark(ref);
  try {
    if (!isKnownRoute(route)) {
      return viewPageNotFound(route);
    }
    const state = getState();
    if (shouldBlockLabViewsForConnectivity(state) && !connectivityGateAllowsRoute(state, route)) {
      return renderConnectivityAccessGate(state);
    }
    const { renderView } = await loadViewsModule();
    return renderView(route);
  } catch (err) {
    telemetry.app('error', 'View render failed', { route, message: err?.message });
    return viewErrorBoundary(route, err);
  } finally {
    const timing = perfMeasure(ref);
    if (timing.ms > 800) {
      telemetry.performance('warn', 'Slow view render', { route, ms: timing.ms });
    }
  }
}
