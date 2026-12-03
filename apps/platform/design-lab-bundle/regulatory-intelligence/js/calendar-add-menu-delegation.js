/**
 * Calendar "+ Add" menu — always loaded with app entry (no lazy chunk).
 * Portaled flyout: opaque RI-DS menu under the trigger (dashboard widget overflow-safe).
 */
import './calendar-nav-shared.js';
import {
  openManualCalendarDialog,
  openNoteDialog,
  openReminderDialog,
} from './platform/calendar-manual-events.js';

const calAddMenuOpts = new WeakMap();
const addMenuByTrigger = new WeakMap();
const triggerByAddMenu = new WeakMap();
let installed = false;

const MENU_PORTAL_CLASS = 'ri-cal-add-menu--portaled';

function calendarAddMenuHost(btn) {
  return btn.closest('[data-c1-cal-root], [data-ri-reg-calendar]');
}

function defaultOpts(host) {
  return {
    getSelectedDate: () => host.dataset.c1CalSelected || host.dataset.riRegSelected || '',
    onSaved: () => host.dispatchEvent(new CustomEvent('ri-cal-manual-saved', { bubbles: false })),
  };
}

function resolveAddMenuOpts(btn) {
  const host = calendarAddMenuHost(btn);
  const opts = host ? calAddMenuOpts.get(host) || defaultOpts(host) : null;
  if (host && opts) calAddMenuOpts.set(host, opts);
  return opts || {};
}

function activateAddMenuKind(btn, menu, kind) {
  if (!kind) return;
  const opts = resolveAddMenuOpts(btn);
  const onSaved = opts.onSaved;
  const date = opts.getSelectedDate?.() || '';
  closeAllAddMenus();
  const opener = btn;
  if (kind === 'note') openNoteDialog({ defaultDate: date, onSaved, opener });
  else if (kind === 'reminder') openReminderDialog({ defaultDate: date, onSaved, opener });
  else openManualCalendarDialog({ mode: 'create', defaultDate: date, onSaved, opener });
}

function bindAddMenuItems(menu, btn) {
  if (menu.dataset.riCalAddMenuItemsBound === '1') return;
  menu.dataset.riCalAddMenuItemsBound = '1';
  menu.addEventListener(
    'click',
    (ev) => {
      const item = ev.target instanceof Element ? ev.target.closest('[data-ri-cal-add-kind]') : null;
      if (!item || !menu.contains(item)) return;
      ev.preventDefault();
      ev.stopPropagation();
      activateAddMenuKind(btn, menu, item.getAttribute('data-ri-cal-add-kind'));
    },
    true,
  );
}

function positionAddMenu(btn, menu) {
  const rect = btn.getBoundingClientRect();
  menu.style.position = 'fixed';
  menu.style.left = 'auto';
  menu.style.right = `${Math.round(window.innerWidth - rect.right)}px`;
  menu.style.minWidth = '168px';
  menu.style.zIndex = '12100';
  const margin = 4;
  const estimated = menu.offsetHeight > 0 ? menu.offsetHeight : 132;
  const below = rect.bottom + margin;
  const fitsBelow = below + estimated <= window.innerHeight - 8;
  if (fitsBelow) {
    menu.style.top = `${Math.round(below)}px`;
    menu.style.bottom = 'auto';
  } else {
    menu.style.top = 'auto';
    menu.style.bottom = `${Math.round(window.innerHeight - rect.top + margin)}px`;
  }
}

function ensurePortaledMenu(btn) {
  let menu = addMenuByTrigger.get(btn);
  if (menu?.isConnected) return menu;
  if (btn.nextElementSibling?.matches?.('.ri-cal-add-menu')) {
    btn.nextElementSibling.remove();
  }
  menu = document.createElement('div');
  menu.className = `ri-cal-add-menu ri-ds-menu__panel ${MENU_PORTAL_CLASS}`;
  menu.setAttribute('role', 'menu');
  menu.hidden = true;
  menu.innerHTML = `<button type="button" class="ri-ds-menu__item" role="menuitem" data-ri-cal-add-kind="note">Add note</button>
    <button type="button" class="ri-ds-menu__item" role="menuitem" data-ri-cal-add-kind="event">Add event</button>
    <button type="button" class="ri-ds-menu__item" role="menuitem" data-ri-cal-add-kind="reminder">Add reminder</button>`;
  document.body.appendChild(menu);
  bindAddMenuItems(menu, btn);
  addMenuByTrigger.set(btn, menu);
  triggerByAddMenu.set(menu, btn);
  return menu;
}

export function closeAllAddMenus() {
  document.querySelectorAll('.ri-cal-add-menu').forEach((m) => {
    m.classList.remove('is-open');
    m.hidden = true;
  });
  document.querySelectorAll('[data-ri-cal-add-menu][aria-expanded="true"]').forEach((b) =>
    b.setAttribute('aria-expanded', 'false'),
  );
}

function toggleAddMenuPanel(btn, opts) {
  const menu = ensurePortaledMenu(btn);
  const open = !menu.classList.contains('is-open');
  closeAllAddMenus();
  if (open) {
    positionAddMenu(btn, menu);
    menu.classList.add('is-open');
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    const calHost = calendarAddMenuHost(btn);
    if (calHost && opts) calAddMenuOpts.set(calHost, opts);
  }
}

/** Dashboard widget — menu item clicks (capture on root when needed). */
export function onCalendarAddMenuKindClick(ev, root) {
  const item = ev.target instanceof Element ? ev.target.closest('[data-ri-cal-add-kind]') : null;
  if (!item) return false;
  const menu = item.closest('.ri-cal-add-menu');
  const btn = triggerByAddMenu.get(menu) || (menu?.previousElementSibling?.matches?.('[data-ri-cal-add-menu]') ? menu.previousElementSibling : null);
  if (!menu || !btn || !root?.contains(btn)) return false;
  ev.preventDefault();
  ev.stopPropagation();
  activateAddMenuKind(btn, menu, item.getAttribute('data-ri-cal-add-kind'));
  return true;
}

export function registerCalendarAddMenuRoot(root, opts) {
  if (!root) return;
  calAddMenuOpts.set(root, opts);
  root.dataset.riCalAddMenuBound = '1';
}

/** Dashboard calendar root capture — trusted pointer clicks may not reach document bubble. */
export function onCalendarAddMenuTriggerClick(btn) {
  if (!btn) return;
  const host = calendarAddMenuHost(btn);
  const opts = host ? calAddMenuOpts.get(host) || defaultOpts(host) : null;
  if (host && opts) calAddMenuOpts.set(host, opts);
  toggleAddMenuPanel(btn, opts || {});
}

export function installCalendarAddMenuDelegation() {
  if (installed) return;
  installed = true;
  document.addEventListener(
    'click',
    (ev) => {
      const target = ev.target instanceof Element ? ev.target : ev.target?.parentElement;
      const kindItem = target?.closest?.('[data-ri-cal-add-kind]');
      if (kindItem) {
        const menu = kindItem.closest('.ri-cal-add-menu');
        const btn = menu ? triggerByAddMenu.get(menu) : null;
        if (menu && btn && btn.closest('[data-c1-cal-root]')) {
          ev.preventDefault();
          ev.stopPropagation();
          activateAddMenuKind(btn, menu, kindItem.getAttribute('data-ri-cal-add-kind'));
          return;
        }
      }
      const btn = target?.closest?.('[data-ri-cal-add-menu]');
      if (btn) {
        if (btn.closest('[data-c1-cal-root]')) return;
        onCalendarAddMenuTriggerClick(btn);
        return;
      }
      const inMenu = target?.closest?.('.ri-cal-add-menu');
      if (inMenu) return;
      closeAllAddMenus();
    },
    true,
  );
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') closeAllAddMenus();
  });
}

if (typeof document !== 'undefined') {
  installCalendarAddMenuDelegation();
}