/**
 * Concept 1 header notification bell — chrome swap only; reuses tenant notification data.
 */
import { esc } from './data.js';
import { navIcon } from '../nav-icons.js';
import {
  getState,
  subscribe,
  buildNotifications,
  markNotificationRead,
} from '../store.js';
import { isConnectedBackendActive, shouldHideDemoRegulatoryData } from '../platform/connected-mode.js';
import { isConcept1DashboardRoute } from './concept1-header-route.js';
import {
  getConnectedNotifications,
  getConnectedNotificationsUnreadCount,
  loadConnectedNotifications,
  markConnectedNotificationRead,
} from '../platform/connected-notifications.js';
import { isOperationalDashboardNotification } from './concept1-operational-notifications.js';
import { formatDate } from '../components.js';

const ROOT_ID = 'c1-chrome-notifications';

function tenantNotificationsReady(state) {
  if (!isConnectedBackendActive(state)) return false;
  const mode = state.connectivity?.mode;
  if (
    mode === 'connecting' ||
    mode === 'org_selection_required' ||
    mode === 'auth_required' ||
    mode === 'org_access_denied' ||
    mode === 'connected_error'
  ) {
    return false;
  }
  const orgId = state.platformConfig?.backendSession?.organisationId || state.platformConfig?.organisationId;
  return Boolean(orgId);
}

function unreadCount(state) {
  if (isConnectedBackendActive(state)) {
    if (!tenantNotificationsReady(state)) return 0;
    const items = getConnectedNotifications(state).filter((n) => isOperationalDashboardNotification(n, state));
    return items.filter((n) => !n.read).length;
  }
  if (shouldHideDemoRegulatoryData(state)) return 0;
  return buildNotifications(state, state.scenarioId).filter((n) => !n.read).length;
}

function notificationItems(state) {
  if (isConnectedBackendActive(state) && !tenantNotificationsReady(state)) return [];
  let list = isConnectedBackendActive(state)
    ? getConnectedNotifications(state)
    : buildNotifications(state, state.scenarioId);
  if (isConnectedBackendActive(state)) {
    list = list.filter((n) => isOperationalDashboardNotification(n, state));
  }
  const sorted = [...list].sort((a, b) => {
    if (a.read !== b.read) return a.read ? 1 : -1;
    return String(b.at).localeCompare(String(a.at));
  });
  return sorted.slice(0, 8);
}

function renderPanelList(state) {
  if (isConnectedBackendActive(state) && !tenantNotificationsReady(state)) {
    return `<p class="ri-dash-c1-notify__empty">Notifications load after you select an organisation for this tenant.</p>`;
  }
  const items = notificationItems(state);
  if (!items.length) {
    return `<p class="ri-dash-c1-notify__empty">No notifications in your current view.</p>`;
  }
  const connected = isConnectedBackendActive(state);
  return `<ul class="ri-dash-c1-notify__list">${items
    .map((n) => {
      const markBtn = n.read
        ? ''
        : `<button type="button" class="ri-dash-c1-notify__mark" data-c1-mark-read="${esc(n.id)}"${
            connected ? ' data-c1-connected-mark="1"' : ''
          }>Mark read</button>`;
      return `<li class="ri-dash-c1-notify__item${n.read ? ' is-read' : ' is-unread'}">
        <p class="ri-dash-c1-notify__meta"><span class="ri-dash-c1-notify__sev ri-dash-c1-notify__sev--${esc(
          String(n.severity || 'low').toLowerCase(),
        ).replace(/[^a-z0-9]+/g, '-')}">${esc(n.severity || '—')}</span> · <time>${esc(formatDate(n.at))}</time></p>
        <p class="ri-dash-c1-notify__msg">${esc(n.message || n.title || '')}</p>
        <div class="ri-dash-c1-notify__actions">
          <a class="ri-dash-c1-notify__open" href="${esc(n.href || '#/notifications')}">Open</a>
          ${markBtn}
        </div>
      </li>`;
    })
    .join('')}</ul>`;
}

function createBellHost() {
  const host = document.createElement('div');
  host.id = ROOT_ID;
  host.className = 'ri-dash-c1-notify';
  host.innerHTML = `<button type="button" class="ri-dash-c1-notify__bell" data-c1-notify-toggle aria-expanded="false" aria-haspopup="dialog" aria-controls="c1-notify-panel" aria-label="Notifications">
      <span class="ri-dash-c1-notify__icon">${navIcon('bell')}</span>
      <span class="ri-dash-c1-notify__badge" data-c1-notify-badge hidden aria-hidden="true">0</span>
    </button>
    <div class="ri-dash-c1-notify__panel" id="c1-notify-panel" role="dialog" aria-label="Recent notifications" hidden>
      <header class="ri-dash-c1-notify__head">
        <h2 class="ri-dash-c1-notify__title">Notifications</h2>
        <p class="ri-dash-c1-notify__sub" data-c1-notify-sub>Unread and recent items</p>
      </header>
      <div class="ri-dash-c1-notify__body" data-c1-notify-body></div>
      <footer class="ri-dash-c1-notify__foot">
        <a class="ri-dash-c1-notify__all" href="#/notifications">View all notifications</a>
      </footer>
    </div>`;
  return host;
}

function positionPanel(host) {
  const bell = host.querySelector('[data-c1-notify-toggle]');
  const panel = host.querySelector('.ri-dash-c1-notify__panel');
  if (!bell || !panel || !host.classList.contains('is-open')) return;
  const r = bell.getBoundingClientRect();
  const panelW = Math.min(360, window.innerWidth - 24);
  panel.style.width = `${panelW}px`;
  let left = r.right - panelW;
  left = Math.max(12, Math.min(left, window.innerWidth - panelW - 12));
  panel.style.top = `${Math.round(r.bottom + 8)}px`;
  panel.style.left = `${Math.round(left)}px`;
}

function updateBadge(host, state) {
  const badge = host.querySelector('[data-c1-notify-badge]');
  const count = unreadCount(state);
  const toggle = host.querySelector('[data-c1-notify-toggle]');
  if (!badge || !toggle) return;
  if (count > 0) {
    badge.hidden = false;
    badge.textContent = count > 99 ? '99+' : String(count);
    toggle.setAttribute('aria-label', `${count} unread notifications`);
  } else {
    badge.hidden = true;
    badge.textContent = '';
    toggle.setAttribute('aria-label', 'Notifications');
  }
  const sub = host.querySelector('[data-c1-notify-sub]');
  if (sub) sub.textContent = count ? `${count} unread` : 'No unread notifications';
}

function renderPanelBody(host, state) {
  const body = host.querySelector('[data-c1-notify-body]');
  if (body) body.innerHTML = renderPanelList(state);
}

function closePanel(host) {
  host.classList.remove('is-open');
  const panel = host.querySelector('.ri-dash-c1-notify__panel');
  const toggle = host.querySelector('[data-c1-notify-toggle]');
  panel?.setAttribute('hidden', '');
  toggle?.setAttribute('aria-expanded', 'false');
}

async function openPanel(host) {
  const state = getState();
  if (tenantNotificationsReady(state)) {
    try {
      await loadConnectedNotifications(state);
    } catch {
      /* show cached / empty */
    }
  }
  renderPanelBody(host, getState());
  updateBadge(host, getState());
  host.classList.add('is-open');
  const panel = host.querySelector('.ri-dash-c1-notify__panel');
  const toggle = host.querySelector('[data-c1-notify-toggle]');
  panel?.removeAttribute('hidden');
  toggle?.setAttribute('aria-expanded', 'true');
  requestAnimationFrame(() => positionPanel(host));
}

function bindBell(host) {
  if (host.dataset.c1NotifyBound === '1') return;
  host.dataset.c1NotifyBound = '1';

  host.querySelector('[data-c1-notify-toggle]')?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (host.classList.contains('is-open')) closePanel(host);
    else openPanel(host);
  });

  host.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-c1-mark-read]');
    if (!btn) return;
    ev.preventDefault();
    const id = btn.getAttribute('data-c1-mark-read');
  const connected = btn.hasAttribute('data-c1-connected-mark');
    try {
      if (connected && isConnectedBackendActive(getState())) {
        await markConnectedNotificationRead(getState(), id);
      } else {
        markNotificationRead(id);
      }
      renderPanelBody(host, getState());
      updateBadge(host, getState());
    } catch {
      /* toast handled elsewhere on full page */
    }
  });

  document.addEventListener(
    'click',
    (ev) => {
      if (!host.classList.contains('is-open')) return;
      if (host.contains(ev.target)) return;
      closePanel(host);
    },
    true,
  );

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && host.classList.contains('is-open')) closePanel(host);
  });

  window.addEventListener('resize', () => {
    if (host.classList.contains('is-open')) positionPanel(host);
  });
}

const CUSTOMIZE_CHROME_ID = 'c1-chrome-customize';

/** Bell sits directly before Alerts, or before the customise control that itself precedes Alerts. */
function bellPrecedesAlerts(host, chromeRight, alerts) {
  if (host.parentElement !== chromeRight) return false;
  const next = host.nextElementSibling;
  if (next === alerts) return true;
  return next?.id === CUSTOMIZE_CHROME_ID && next.nextElementSibling === alerts;
}

export function remountConcept1NotificationBell() {
  sync();
}

/** RI-DS-018 — mount approved notification bell on every operational RI page (customise icon remains Concept 1 only). */
function mountBell() {
  const chromeRight = document.querySelector('.ri-chrome__right');
  const alerts = document.getElementById('chrome-notifications');
  const askRi = document.getElementById('chrome-ask-ri');
  if (!chromeRight || !alerts || !askRi) return;
  let host = document.getElementById(ROOT_ID);
  if (!host) host = createBellHost();
  if (!bellPrecedesAlerts(host, chromeRight, alerts)) {
    const customize = document.getElementById(CUSTOMIZE_CHROME_ID);
    const anchor =
      isConcept1DashboardRoute() &&
      customize?.parentElement === chromeRight &&
      customize.nextElementSibling === alerts
        ? customize
        : alerts;
    anchor.insertAdjacentElement('beforebegin', host);
  }
  bindBell(host);
  const state = getState();
  updateBadge(host, state);
  if (host.classList.contains('is-open')) {
    renderPanelBody(host, state);
    positionPanel(host);
  }
}

function sync() {
  mountBell();
}

let subscribed = false;
function start() {
  if (!subscribed) {
    subscribed = true;
    subscribe(() => {
      const host = document.getElementById(ROOT_ID);
      if (host) {
        updateBadge(host, getState());
        if (host.classList.contains('is-open')) renderPanelBody(host, getState());
      }
    });
  }
  sync();
  const main = document.getElementById('ri-main');
  if (main) {
    new MutationObserver(() => sync()).observe(main, { childList: true, subtree: true });
  }
  window.addEventListener('hashchange', () => requestAnimationFrame(sync));
  const afterShellChrome = () => {
    observeChromeRight();
    requestAnimationFrame(sync);
  };
  document.addEventListener('ri-chrome-rendered', afterShellChrome);
  document.addEventListener('ri-shell-rendered', afterShellChrome);
  observeChromeRight();
}

function observeChromeRight() {
  const chromeRight = document.querySelector('.ri-chrome__right');
  if (!chromeRight || chromeRight.dataset.c1NotifyChromeObserved === '1') return;
  chromeRight.dataset.c1NotifyChromeObserved = '1';
  new MutationObserver(() => requestAnimationFrame(sync)).observe(chromeRight, { childList: true });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}