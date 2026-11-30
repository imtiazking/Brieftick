/**
 * Concept 1 dashboard layout preferences — scoped per org + user (localStorage on preview).
 */
import { getState } from '../store.js';
import { LAYOUT_ENGINE_VERSION, normalizeConcept1Layout } from './concept1-layout-engine.js';

export const LAYOUT_STORAGE_VERSION = LAYOUT_ENGINE_VERSION;
export const LAYOUT_KEY_PREFIX = 'forgeniq-c1-dashboard-layout-v1';

export function getConcept1LayoutScope() {
  const s = getState();
  const org = s.platformConfig?.backendSession?.organisationId || s.platformConfig?.organisationId || 'demo-org';
  const user =
    s.platformConfig?.backendSession?.userId ||
    s.connectivity?.clerkUserId ||
    s.currentDemoUserId ||
    'anon';
  return { org: String(org).slice(0, 64), user: String(user).slice(0, 64) };
}

export function layoutStorageKey() {
  const { org, user } = getConcept1LayoutScope();
  return `${LAYOUT_KEY_PREFIX}:${org}:${user}`;
}

export function readConcept1LayoutPrefs() {
  try {
    const raw = localStorage.getItem(layoutStorageKey());
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.items)) return null;
    if (!Number.isInteger(data.version) || data.version < 1 || data.version > LAYOUT_STORAGE_VERSION) return null;
    return normalizeConcept1Layout(data);
  } catch {
    return null;
  }
}

export function writeConcept1LayoutPrefs(layout) {
  try {
    localStorage.setItem(
      layoutStorageKey(),
      JSON.stringify({
        ...layout,
        version: LAYOUT_STORAGE_VERSION,
        savedAt: new Date().toISOString(),
        scope: getConcept1LayoutScope(),
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function readWidgetLibraryCollapsed() {
  try {
    return localStorage.getItem(`${layoutStorageKey()}:lib`) === 'collapsed';
  } catch {
    return false;
  }
}

export function writeWidgetLibraryCollapsed(collapsed) {
  try {
    localStorage.setItem(`${layoutStorageKey()}:lib`, collapsed ? 'collapsed' : 'expanded');
  } catch {
    /* ignore */
  }
}