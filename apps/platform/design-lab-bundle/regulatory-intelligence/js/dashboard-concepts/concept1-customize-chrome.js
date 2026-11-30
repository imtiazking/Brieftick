/**
 * Concept 1 — compact customise control in global shell header (Concept 1 route only).
 */
import { navIcon } from '../nav-icons.js';

const ROOT_ID = 'c1-chrome-customize';

function syncActive() {
  const btn = document.querySelector(`#${ROOT_ID} [data-c1-customize-open]`);
  if (!btn) return;
  const active = document.documentElement.dataset.c1DashboardEdit === '1';
  btn.classList.toggle('is-active', active);
  btn.setAttribute('aria-pressed', active ? 'true' : 'false');
}

function createHost() {
  const host = document.createElement('div');
  host.id = ROOT_ID;
  host.className = 'ri-dash-c1-customize-chrome-wrap';
  host.innerHTML = `<button type="button" class="ri-dash-c1-customize-chrome" data-c1-customize-open aria-pressed="false" aria-label="Customise Dashboard" title="Customise Dashboard">
    <span class="ri-dash-c1-customize-chrome__icon">${navIcon('layoutDashboard')}</span>
  </button>`;
  return host;
}

export function mountConcept1CustomizeChrome() {
  const onRoute = /#\/dashboard-concepts\/1(?:\b|\/|$)/.test(window.location.hash || '');
  const concept = document.querySelector('[data-dash-concept="1"]');
  const chromeRight = document.querySelector('.ri-chrome__right');
  if (!onRoute || !concept || !chromeRight) {
    document.getElementById(ROOT_ID)?.remove();
    return;
  }
  let host = document.getElementById(ROOT_ID);
  if (!host) host = createHost();
  const platformHome = chromeRight.querySelector('a[href="/"]');
  if (host.parentElement?.id === 'chrome-notifications' || host.parentElement !== chromeRight) {
    chromeRight.appendChild(host);
  }
  if (platformHome) chromeRight.insertBefore(host, platformHome);
  const bell = document.getElementById('c1-chrome-notifications');
  if (bell && host.previousElementSibling !== bell) {
    chromeRight.insertBefore(host, bell.nextElementSibling);
  }
  syncActive();
}

function start() {
  const obs = new MutationObserver(() => requestAnimationFrame(mountConcept1CustomizeChrome));
  const main = document.getElementById('ri-main');
  if (main) obs.observe(main, { childList: true, subtree: true });
  window.addEventListener('hashchange', () => requestAnimationFrame(mountConcept1CustomizeChrome));
  const editObs = new MutationObserver(() => syncActive());
  editObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-c1-dashboard-edit'] });
  mountConcept1CustomizeChrome();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}