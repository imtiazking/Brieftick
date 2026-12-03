/**
 * Viewport-centred calendar modals — approved RI design-system glass (publication / obligation pattern).
 */
import { dsIcons } from '../design-system/icons.js';

export const CAL_MODAL_OPEN_CLASS = 'ri-cal-modal-open';

let lastCalendarModalOpener = null;

export function calendarModalHead({ title, titleId }) {
  return `<header class="ri-ds-modal__head">
    <h3 class="ri-ds-modal__title" id="${titleId}">${title}</h3>
    <button type="button" class="ri-ds-modal__close" data-ri-cal-modal-close aria-label="Close">${dsIcons.x}</button>
  </header>`;
}

function bindCalendarDialogChrome(dlg) {
  dlg.querySelector('[data-ri-cal-modal-close]')?.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => {
    document.documentElement.classList.remove(CAL_MODAL_OPEN_CLASS);
    const opener = lastCalendarModalOpener;
    lastCalendarModalOpener = null;
    if (opener && document.contains(opener)) {
      try {
        opener.focus();
      } catch {
        /* ignore */
      }
    }
  });
  dlg.addEventListener('cancel', (ev) => {
    ev.preventDefault();
    dlg.close();
  });
}

/** Mount a single body-level dialog; removes any prior instance with the same data attribute. */
export function openBodyCalendarDialog({ dialogAttr, innerHtml, opener = null }) {
  lastCalendarModalOpener = opener;
  const sel = `[${dialogAttr}]`;
  document.querySelector(sel)?.remove();
  const dlg = document.createElement('dialog');
  dlg.className = 'ri-dialog ri-ds-modal ri-cal-modal';
  dlg.setAttribute(dialogAttr, '');
  dlg.setAttribute('aria-modal', 'true');
  dlg.innerHTML = innerHtml;
  document.body.appendChild(dlg);
  bindCalendarDialogChrome(dlg);
  document.documentElement.classList.add(CAL_MODAL_OPEN_CLASS);
  dlg.showModal();
  return dlg;
}