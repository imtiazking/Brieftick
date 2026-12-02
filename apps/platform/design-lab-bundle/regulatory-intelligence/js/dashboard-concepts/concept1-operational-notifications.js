/**
 * Dashboard bell — hide only notifications with confirmed UAT/test provenance.
 */
import { getConnectedCatalogue, isAuthorisedUatLabRow } from '../platform/connected-catalogue.js';
import { getState, getViewPublications } from '../store.js';

function uatNotificationIdsFromWatchlistMatches(state) {
  const cat = getConnectedCatalogue(state);
  const pubById = new Map(getViewPublications().map((p) => [p.id, p]));
  const ids = new Set();
  for (const m of cat.watchlistMatches || []) {
    const notifId = m.notification_id || m.notificationId;
    const pubId = m.publication_id || m.publicationId;
    if (!notifId || !pubId) continue;
    const pub = pubById.get(pubId);
    if (pub && isAuthorisedUatLabRow(pub)) ids.add(String(notifId));
  }
  return ids;
}

/** True only when row/payload/linked publication carries authorised-UAT provenance. */
export function isConfirmedUatNotification(n, state = getState()) {
  if (!n) return false;
  if (isAuthorisedUatLabRow(n)) return true;
  if (n.payload && typeof n.payload === 'object' && isAuthorisedUatLabRow(n.payload)) return true;

  const entityId = n.entityId && n.entityId !== '—' ? String(n.entityId) : '';
  if (entityId && String(n.entityType || '').toLowerCase() === 'publication') {
    const pub = getViewPublications().find((p) => p.id === entityId);
    if (pub && isAuthorisedUatLabRow(pub)) return true;
  }

  const notifId = n.id != null ? String(n.id) : '';
  if (notifId && uatNotificationIdsFromWatchlistMatches(state).has(notifId)) return true;

  return false;
}

export function isOperationalDashboardNotification(n, state = getState()) {
  return !isConfirmedUatNotification(n, state);
}