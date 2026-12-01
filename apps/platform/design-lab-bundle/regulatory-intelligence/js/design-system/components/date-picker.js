/**
 * Premium dark calendar — single date and date range (DS-005).
 */

import { dsIcons } from '../icons.js';

const DOW = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function sameDay(a, b) {
  return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function formatDate(d) {
  if (!d) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseISO(value) {
  if (!value) return null;
  const [y, m, d] = String(value).split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

/**
 * @param {HTMLElement} root
 * @param {{
 *   id: string,
 *   mode?: 'single' | 'range',
 *   value?: string | {from?: string, to?: string},
 *   disabledDates?: string[],
 *   onChange?: (value: any) => void,
 * }} opts
 */
export function mountDatePicker(root, opts) {
  const mode = opts.mode || 'single';
  let open = false;
  let cursor = startOfDay(new Date());
  let single = mode === 'single' ? parseISO(opts.value) : null;
  let rangeFrom = mode === 'range' ? parseISO(opts.value?.from) : null;
  let rangeTo = mode === 'range' ? parseISO(opts.value?.to) : null;
  const disabled = new Set(opts.disabledDates || []);

  const el = document.createElement('div');
  el.className = 'ri-ds-date';
  el.dataset.dateId = opts.id;

  function label() {
    if (mode === 'range') {
      if (!rangeFrom && !rangeTo) return 'Select date range';
      return `${formatDate(rangeFrom) || '…'} → ${formatDate(rangeTo) || '…'}`;
    }
    return single ? formatDate(single) : 'Select date';
  }

  function inRange(day) {
    if (!rangeFrom || !rangeTo) return false;
    const t = day.getTime();
    return t >= rangeFrom.getTime() && t <= rangeTo.getTime();
  }

  function emit() {
    if (mode === 'range') {
      opts.onChange?.({ from: formatDate(rangeFrom) || '', to: formatDate(rangeTo) || '' });
    } else {
      opts.onChange?.(formatDate(single) || '');
    }
  }

  function buildDays() {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startOffset; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(new Date(year, month, d));
    return cells;
  }

  function render() {
    const today = startOfDay(new Date());
    const days = buildDays();
    el.innerHTML = `
      <button type="button" class="ri-ds-date__trigger" aria-haspopup="dialog" aria-expanded="${open ? 'true' : 'false'}">
        <span>${label()}</span>
        <span>${dsIcons.calendar}</span>
      </button>
      <div class="ri-ds-calendar" role="dialog" aria-label="Calendar" ${open ? '' : 'hidden'}>
        <div class="ri-ds-calendar__head">
          <button type="button" class="ri-ds-page-btn" data-nav="-1" aria-label="Previous month">${dsIcons.chevronLeft}</button>
          <div class="ri-ds-calendar__title">${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}</div>
          <button type="button" class="ri-ds-page-btn" data-nav="1" aria-label="Next month">${dsIcons.chevronRight}</button>
        </div>
        <div class="ri-ds-calendar__grid">
          ${DOW.map((d) => `<div class="ri-ds-calendar__dow">${d}</div>`).join('')}
          ${days
            .map((day) => {
              if (!day) return '<div></div>';
              const iso = formatDate(day);
              const isDisabled = disabled.has(iso);
              const selected =
                mode === 'single'
                  ? sameDay(day, single)
                  : sameDay(day, rangeFrom) || sameDay(day, rangeTo);
              const classes = [
                'ri-ds-calendar__day',
                selected ? 'is-selected' : '',
                sameDay(day, today) ? 'is-today' : '',
                mode === 'range' && inRange(day) ? 'is-in-range' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return `<button type="button" class="${classes}" data-day="${iso}" ${isDisabled ? 'disabled' : ''} aria-pressed="${selected ? 'true' : 'false'}">${day.getDate()}</button>`;
            })
            .join('')}
        </div>
        <div class="ri-ds-calendar__foot">
          <button type="button" class="ri-ds-btn ri-ds-btn--tertiary" data-action="today" style="min-height:32px;padding:4px 10px;font-size:12px">Today</button>
          <button type="button" class="ri-ds-btn ri-ds-btn--tertiary" data-action="clear" style="min-height:32px;padding:4px 10px;font-size:12px">Clear</button>
        </div>
      </div>
    `;
    el.classList.toggle('is-open', open);
  }

  el.addEventListener('click', (event) => {
    const target = event.target.closest('[data-nav], [data-day], [data-action], .ri-ds-date__trigger');
    if (!target) return;
    if (target.matches('.ri-ds-date__trigger')) {
      open = !open;
      render();
      return;
    }
    if (target.hasAttribute('data-nav')) {
      const delta = Number(target.getAttribute('data-nav'));
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1);
      render();
      return;
    }
    if (target.getAttribute('data-action') === 'today') {
      const t = startOfDay(new Date());
      cursor = new Date(t.getFullYear(), t.getMonth(), 1);
      if (mode === 'single') {
        single = t;
        open = false;
      } else if (!rangeFrom || (rangeFrom && rangeTo)) {
        rangeFrom = t;
        rangeTo = null;
      } else {
        rangeTo = t;
        if (rangeTo < rangeFrom) [rangeFrom, rangeTo] = [rangeTo, rangeFrom];
        open = false;
      }
      emit();
      render();
      return;
    }
    if (target.getAttribute('data-action') === 'clear') {
      single = null;
      rangeFrom = null;
      rangeTo = null;
      emit();
      render();
      return;
    }
    if (target.hasAttribute('data-day')) {
      const day = parseISO(target.getAttribute('data-day'));
      if (mode === 'single') {
        single = day;
        open = false;
        emit();
        render();
        return;
      }
      if (!rangeFrom || (rangeFrom && rangeTo)) {
        rangeFrom = day;
        rangeTo = null;
      } else {
        rangeTo = day;
        if (rangeTo < rangeFrom) [rangeFrom, rangeTo] = [rangeTo, rangeFrom];
        open = false;
      }
      emit();
      render();
    }
  });

  el.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open) {
      open = false;
      render();
    }
  });

  const onDoc = (event) => {
    if (!el.contains(event.target) && open) {
      open = false;
      render();
    }
  };
  document.addEventListener('mousedown', onDoc);

  root.appendChild(el);
  render();

  return {
    destroy: () => {
      document.removeEventListener('mousedown', onDoc);
      el.remove();
    },
  };
}
