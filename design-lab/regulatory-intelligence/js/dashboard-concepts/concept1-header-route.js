/**
 * Concept 1 route guard — header chrome mounts from hash, not workspace DOM.
 */
export function isConcept1DashboardRoute() {
  try {
    return (location.hash || '').includes('/dashboard-concepts/1');
  } catch {
    return false;
  }
}