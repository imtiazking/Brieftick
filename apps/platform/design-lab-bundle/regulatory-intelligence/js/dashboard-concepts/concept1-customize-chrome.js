/**
 * Concept 1 — compact customise control in global shell header (Concept 1 route only).
 */
import { navIcon } from '../nav-icons.js';
import { isConcept1DashboardRoute } from './concept1-header-route.js';

const ROOT_ID = 'c1-chrome-customize';

function syncActive() {
  const btn = document.querySelector(`#${ROOT_ID} [data-c1-customize-open]`);
  if (!btn) return;
  const editing =
    document.documentElement.dataset.c1DashboardEdit === '1' ||
    document.querySelector('[data-dash-concept="1"]')?.classList.contains('ri-dash-c1--editing');
  const libExpanded = document.documentElement.dataset.c1WidgetLib !== 'collapsed';
  const active = editing && libExpanded;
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
  const onRoute = isConcept1DashboardRoute();
  const chromeRight = document.querySelector('.ri-chrome__right');
  if (!onRoute) {
    document.getElementById(ROOT_ID)?.remove();
    return;
  }
  if (!chromeRight) return;
  let host = document.getElementById(ROOT_ID);
  if (!host) host = createHost();
  const platformHome = chromeRight.querySelector('a[href="/"]');
  const bell = document.getElementById('c1-chrome-notifications');
  if (bell?.parentElement === chromeRight) {
    if (host.previousElementSibling !== bell) bell.after(host);
  } else if (platformHome?.parentElement === chromeRight) {
    if (host.nextElementSibling !== platformHome) chromeRight.insertBefore(host, platformHome);
  } else if (host.parentElement !== chromeRight) {
    chromeRight.appendChild(host);
  }
  syncActive();
}

function observeCustomizeChromeRight() {
  const chromeRight = document.querySelector('.ri-chrome__right');
  if (!chromeRight || chromeRight.dataset.c1CustomizeChromeObserved === '1') return;
  chromeRight.dataset.c1CustomizeChromeObserved = '1';
  new MutationObserver(() => requestAnimationFrame(mountConcept1CustomizeChrome)).observe(chromeRight, {
    childList: true,
  });
}

function start() {
  const obs = new MutationObserver(() => requestAnimationFrame(mountConcept1CustomizeChrome));
  const main = document.getElementById('ri-main');
  if (main) obs.observe(main, { childList: true, subtree: true });
  window.addEventListener('hashchange', () => requestAnimationFrame(mountConcept1CustomizeChrome));
  const afterShellChrome = () => {
    observeCustomizeChromeRight();
    requestAnimationFrame(mountConcept1CustomizeChrome);
  };
  document.addEventListener('ri-chrome-rendered', afterShellChrome);
  document.addEventListener('ri-shell-rendered', afterShellChrome);
  observeCustomizeChromeRight();
  const editObs = new MutationObserver(() => syncActive());
  editObs.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-c1-dashboard-edit', 'data-c1-widget-lib'],
  });
  document.addEventListener('ri-c1-customize-sync', () => requestAnimationFrame(syncActive));
  mountConcept1CustomizeChrome();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}