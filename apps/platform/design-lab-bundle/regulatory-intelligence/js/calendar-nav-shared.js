/**
 * Dashboard widget ↔ dedicated #/calendar navigation handoff (shared selection + filters).
 */
import { readPersistedCalendarSelection, writePersistedCalendarSelection } from './calendar-intelligence-shared.js';

export const CAL_DASH_HANDOFF_KEY = 'ri-cal-dash-handoff';

const DASH_TO_PAGE_CAT = {
  ALL: 'ALL',
  publication: 'publication',
  consultation: 'consultation',
  deadline: 'deadline',
  watchlist: 'watchlist',
  manual: 'manual',
};

export function writeCalendarDashHandoff({ ym, selected, filterId }) {
  try {
    sessionStorage.setItem(
      CAL_DASH_HANDOFF_KEY,
      JSON.stringify({
        ym: ym || '',
        selected: selected || '',
        category: DASH_TO_PAGE_CAT[filterId] || DASH_TO_PAGE_CAT.ALL,
        view: 'month',
      }),
    );
  } catch {
    /* ignore */
  }
}

export function peekCalendarDashHandoff() {
  try {
    const raw = sessionStorage.getItem(CAL_DASH_HANDOFF_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function consumeCalendarDashHandoff() {
  const hit = peekCalendarDashHandoff();
  if (hit) {
    try {
      sessionStorage.removeItem(CAL_DASH_HANDOFF_KEY);
    } catch {
      /* ignore */
    }
  }
  return hit;
}

export function navigateToFullCalendarFromDashboard(root) {
  if (!root) return;
  const ym = root.dataset.c1CalYm || '';
  const selected = root.dataset.c1CalSelected || readPersistedCalendarSelection('');
  const filterId = root.dataset.c1CalFilter || 'ALL';
  if (selected) writePersistedCalendarSelection(selected);
  writeCalendarDashHandoff({ ym, selected, filterId });
  if (location.hash !== '#/calendar') location.hash = '#/calendar';
}

let dashNavInstalled = false;

/** Capture-phase handler survives Concept 1 workspace repaints that drop widget listeners. */
export function installCalendarDashNavDelegation() {
  if (dashNavInstalled || typeof document === 'undefined') return;
  dashNavInstalled = true;
  document.addEventListener(
    'click',
    (ev) => {
      const raw = ev.target;
      const el = raw instanceof Element ? raw : raw?.parentElement instanceof Element ? raw.parentElement : null;
      const link = el?.closest?.('[data-ri-cal-full-nav]');
      if (!link) return;
      const root = link.closest('[data-c1-cal-root]');
      if (!root) return;
      ev.preventDefault();
      navigateToFullCalendarFromDashboard(root);
    },
    true,
  );
}

installCalendarDashNavDelegation();