/**
 * Calendar "+ Add" menu — always loaded with app entry (no lazy chunk).
 */
import {
  openManualCalendarDialog,
  openNoteDialog,
  openReminderDialog,
} from './platform/calendar-manual-events.js';

const calAddMenuOpts = new WeakMap();
let installed = false;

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
  menu.classList.remove('is-open');
  btn.setAttribute('aria-expanded', 'false');
  if (kind === 'note') openNoteDialog({ defaultDate: date, onSaved });
  else if (kind === 'reminder') openReminderDialog({ defaultDate: date, onSaved });
  else openManualCalendarDialog({ mode: 'create', defaultDate: date, onSaved });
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

function toggleAddMenuPanel(btn, opts) {
  let menu = btn.nextElementSibling?.matches?.('.ri-cal-add-menu') ? btn.nextElementSibling : null;
  if (!menu) {
    menu = document.createElement('div');
    menu.className = 'ri-cal-add-menu ri-ds-menu__panel';
    menu.setAttribute('role', 'menu');
    menu.innerHTML = `<button type="button" class="ri-ds-menu__item" role="menuitem" data-ri-cal-add-kind="note">Add note</button>
      <button type="button" class="ri-ds-menu__item" role="menuitem" data-ri-cal-add-kind="event">Add event</button>
      <button type="button" class="ri-ds-menu__item" role="menuitem" data-ri-cal-add-kind="reminder">Add reminder</button>`;
    btn.insertAdjacentElement('afterend', menu);
    bindAddMenuItems(menu, btn);
  }
  const open = !menu.classList.contains('is-open');
  document.querySelectorAll('.ri-cal-add-menu.is-open').forEach((m) => m.classList.remove('is-open'));
  menu.classList.toggle('is-open', open);
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  const calHost = calendarAddMenuHost(btn);
  if (calHost && opts) calAddMenuOpts.set(calHost, opts);
}

/** Dashboard widget — menu item clicks (capture on root when needed). */
export function onCalendarAddMenuKindClick(ev, root) {
  const item = ev.target instanceof Element ? ev.target.closest('[data-ri-cal-add-kind]') : null;
  if (!item || !root?.contains(item)) return false;
  const menu = item.closest('.ri-cal-add-menu');
  const btn =
    menu?.previousElementSibling?.matches?.('[data-ri-cal-add-menu]') ? menu.previousElementSibling : null;
  if (!menu || !btn) return false;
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
  // Capture phase — dashboard masonry/widgets may stop bubble before document (RI calendar Add menu fix).
  document.addEventListener(
    'click',
    (ev) => {
      const target = ev.target instanceof Element ? ev.target : ev.target?.parentElement;
      const btn = target?.closest?.('[data-ri-cal-add-menu]');
      if (btn) {
        // Concept 1 dashboard widget uses root capture — avoid double-toggle here.
        if (btn.closest('[data-c1-cal-root]')) return;
        onCalendarAddMenuTriggerClick(btn);
        return;
      }
      if (ev.target.closest('.ri-cal-add-menu')) return;
      document.querySelectorAll('.ri-cal-add-menu.is-open').forEach((m) => m.classList.remove('is-open'));
      document.querySelectorAll('[data-ri-cal-add-menu][aria-expanded="true"]').forEach((b) =>
        b.setAttribute('aria-expanded', 'false'),
      );
    },
    true,
  );
}

if (typeof document !== 'undefined') {
  installCalendarAddMenuDelegation();
}