/**
 * Concept 1 route guard — header chrome mounts from hash, not workspace DOM.
 * Operational RI dashboard (`#/dashboard`) and the Concept 1 preview share this chrome.
 * Market Intelligence and other products are never matched here.
 */
export function isConcept1DashboardRoute() {
  try {
    const hash = location.hash || '';
    if (hash.includes('/dashboard-concepts/1')) return true;
    // Exact operational dashboard only — not nested RI routes.
    const path = hash.replace(/^#/, '').split('?')[0];
    return path === '/dashboard' || path === 'dashboard';
  } catch {
    return false;
  }
}