/**
 * RI-CAL-006–010 — manual calendar events (connected mode only).
 */
import { esc, badge, formatDate } from '../components.js';
import { getState } from '../store.js';
import { calendarEventHref, KIND_LABEL } from './connected-calendar.js';
import { tplBtn } from '../design-system/ops-layouts.js';
import { isConnectedBackendActive } from './connected-mode.js';

const DEMO_STORAGE_KEY = 'ri-cal-demo-manual-v1';

const LINK_TYPES = ['Publication', 'Obligation', 'Impact Assessment', 'Action', 'Regulatory Change'];

function apiBase(state) {
  return (state.platformConfig?.apiBaseUrl || '/api/ri-lab').replace(/\/$/, '');
}

export function manualEventBadge() {
  return badge('Manual', 'info');
}

export function autoEventBadge() {
  return badge('Auto', 'default');
}

function readDemoRows() {
  try {
    const raw = sessionStorage.getItem(DEMO_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeDemoRows(rows) {
  sessionStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(rows));
}

function demoRowToEvent(row) {
  const entryKind = row.entry_kind || 'event';
  const kind = entryKind === 'note' ? 'note' : entryKind === 'reminder' ? 'reminder' : 'manual';
  return {
    id: `CAL-M-DEMO-${row.id}`,
    manualEventId: row.id,
    date: row.event_date,
    kind,
    entryKind,
    title: row.title,
    description: row.description,
    href: '#/calendar',
    kindLabel: KIND_LABEL[kind] || KIND_LABEL.manual,
    eventSource: 'manual',
    editable: true,
    dataProvenance: 'demo',
    ownerUserId: row.owner_user_id,
    linkedRecordType: row.linked_record_type,
    linkedRecordId: row.linked_record_id,
  };
}

/** Presentation-only manual events — isolated from operational tenant API. */
export function getDemoManualCalendarEvents() {
  let rows = readDemoRows();
  if (!rows.length) {
    rows = [
      {
        id: 'demo-board-prep',
        title: '[Demo] Board papers deadline',
        description: 'Fictional demonstration record — not operational tenant data.',
        event_date: '2026-12-15',
        owner_user_id: 'demo-owner',
        linked_record_type: null,
        linked_record_id: null,
      },
      {
        id: 'demo-training',
        title: '[Demo] Annual conduct training',
        description: 'Presentation scenario only.',
        event_date: '2026-12-08',
        owner_user_id: 'demo-owner',
        linked_record_type: null,
        linked_record_id: null,
        recurrence_rule: { freq: 'WEEKLY', interval: 1, until: '2026-12-22' },
      },
    ];
    writeDemoRows(rows);
  }
  return rows.flatMap((row) => {
    if (row.recurrence_rule) {
      const dates = [];
      let d = row.event_date;
      while (d <= (row.recurrence_rule.until || d)) {
        dates.push(d);
        const next = new Date(`${d}T12:00:00Z`);
        next.setUTCDate(next.getUTCDate() + 7);
        d = next.toISOString().slice(0, 10);
        if (d > row.recurrence_rule.until) break;
      }
      return dates.map((date, i) => demoRowToEvent({ ...row, event_date: date, id: `${row.id}-${i}` }));
    }
    return [demoRowToEvent(row)];
  });
}

async function saveDemoManualEvent(mode, event, payload) {
  const rows = [...readDemoRows()];
  if (mode === 'edit' && event?.manualEventId) {
    const idx = rows.findIndex((r) => r.id === event.manualEventId);
    if (idx >= 0) rows[idx] = { ...rows[idx], ...payload, id: event.manualEventId };
  } else {
    rows.push({ id: `demo-${Date.now()}`, ...payload });
  }
  writeDemoRows(rows);
}

async function deleteDemoManualEvent(id) {
  writeDemoRows(readDemoRows().filter((r) => r.id !== id && !String(r.id).startsWith(`${id}-`)));
}

export async function createManualCalendarEvent(payload) {
  const res = await fetch(`${apiBase(getState())}/calendar/events`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.ok) throw new Error(body.error || 'calendar_create_failed');
  return body;
}

export async function updateManualCalendarEvent(id, payload) {
  const res = await fetch(`${apiBase(getState())}/calendar/events/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.ok) throw new Error(body.error || 'calendar_update_failed');
  return body;
}

export async function deleteManualCalendarEvent(id) {
  const res = await fetch(`${apiBase(getState())}/calendar/events/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.ok) throw new Error(body.error || 'calendar_delete_failed');
  return body;
}

function reminderPresetOptions() {
  return [
    { value: '', label: 'No reminders' },
    { value: '1440', label: '1 day before' },
    { value: '10080', label: '1 week before' },
    { value: '1440,60', label: '1 day + 1 hour before' },
  ];
}

function recurrenceOptions() {
  return [
    { value: '', label: 'Does not repeat' },
    { value: 'WEEKLY', label: 'Weekly' },
    { value: 'MONTHLY', label: 'Monthly' },
    { value: 'YEARLY', label: 'Yearly' },
  ];
}

function buildManualEventDialog({ mode = 'create', event = null, defaultDate = '' } = {}) {
  const titleVal = esc(event?.title || '');
  const descVal = esc(event?.description || '');
  const dateVal = esc(event?.date || defaultDate || '');
  const ownerVal = esc(event?.ownerUserId || '');
  const linkType = esc(event?.linkedRecordType || '');
  const linkId = esc(event?.linkedRecordId || '');
  const linkOpts = LINK_TYPES.map((t) => `<option value="${esc(t)}"${t === (event?.linkedRecordType || '') ? ' selected' : ''}>${esc(t)}</option>`).join('');
  return `<dialog class="ri-dialog ri-ds-modal" data-ri-cal-manual-dialog aria-labelledby="ri-cal-manual-title">
    <form method="dialog" class="ri-ds-modal" data-ri-cal-manual-form>
      <h3 class="ri-ds-modal__title" id="ri-cal-manual-title">${mode === 'edit' ? 'Edit event' : 'Create event'}</h3>
      <p class="ri-dash-c1-muted">Manual entries are separate from auto-generated regulatory deadlines (Auto badge), which cannot be edited here.</p>
      <label class="ri-ds-field">Title <input required name="title" class="ri-ds-input" maxlength="500" value="${titleVal}" /></label>
      <label class="ri-ds-field">Date <input required type="date" name="event_date" class="ri-ds-input" value="${dateVal}" /></label>
      <label class="ri-ds-field">Description <textarea name="description" class="ri-ds-input" rows="3" maxlength="4000">${descVal}</textarea></label>
      <label class="ri-ds-field">Owner user id <input name="owner_user_id" class="ri-ds-input" placeholder="Defaults to you" value="${ownerVal}" /></label>
      <label class="ri-ds-field">Link to record type
        <select name="linked_record_type" class="ri-ds-input"><option value="">— None —</option>${linkOpts}</select>
      </label>
      <label class="ri-ds-field">Linked record id <input name="linked_record_id" class="ri-ds-input" value="${linkId}" /></label>
      <label class="ri-ds-field">Recurrence
        <select name="recurrence_freq" class="ri-ds-input">
          ${recurrenceOptions()
            .map((o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`)
            .join('')}
        </select>
      </label>
      <label class="ri-ds-field">Reminders
        <select name="reminder_preset" class="ri-ds-input">
          ${reminderPresetOptions()
            .map((o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`)
            .join('')}
        </select>
      </label>
      <p class="ri-dash-c1-widget-error__msg" data-ri-cal-manual-error hidden role="alert"></p>
      <div class="ri-ds-btn-row">
        ${tplBtn('Cancel', { variant: 'secondary', attrs: 'type="button" data-ri-cal-manual-cancel' })}
        ${tplBtn(mode === 'edit' ? 'Save changes' : 'Create event', { variant: 'primary', attrs: 'type="submit"' })}
      </div>
    </form>
  </dialog>`;
}

function parseReminderPreset(raw) {
  if (!raw) return [];
  return String(raw)
    .split(',')
    .map((v) => Number(v))
    .filter((n) => Number.isFinite(n));
}

function parseRecurrenceFromForm(fd) {
  const freq = fd.get('recurrence_freq');
  if (!freq) return null;
  return { freq: String(freq), interval: 1 };
}

function readFormPayload(fd) {
  const linkedType = String(fd.get('linked_record_type') || '').trim();
  const linkedId = String(fd.get('linked_record_id') || '').trim();
  return {
    title: String(fd.get('title') || '').trim(),
    event_date: String(fd.get('event_date') || '').trim(),
    description: String(fd.get('description') || '').trim() || null,
    owner_user_id: String(fd.get('owner_user_id') || '').trim() || null,
    linked_record_type: linkedType || null,
    linked_record_id: linkedId || null,
    recurrence_rule: parseRecurrenceFromForm(fd),
    reminder_offsets_minutes: parseReminderPreset(fd.get('reminder_preset')),
  };
}

export function ensureManualCalendarDialog() {
  let dlg = document.querySelector('[data-ri-cal-manual-dialog]');
  if (!dlg) {
    const wrap = document.createElement('div');
    wrap.innerHTML = buildManualEventDialog();
    dlg = wrap.firstElementChild;
    document.body.appendChild(dlg);
  }
  return dlg;
}

export function openManualCalendarDialog({ mode, event, defaultDate, onSaved }) {
  const dlg = ensureManualCalendarDialog();
  dlg.innerHTML = buildManualEventDialog({ mode, event, defaultDate }).trim();
  const form = dlg.querySelector('[data-ri-cal-manual-form]');
  const err = dlg.querySelector('[data-ri-cal-manual-error]');
  dlg.querySelector('[data-ri-cal-manual-cancel]')?.addEventListener('click', () => dlg.close());
  form?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    err.hidden = true;
    try {
      const payload = readFormPayload(new FormData(form));
      if (isConnectedBackendActive(getState())) {
        try {
          if (mode === 'edit' && event?.manualEventId) {
            await updateManualCalendarEvent(event.manualEventId, payload);
          } else {
            await createManualCalendarEvent(payload);
          }
        } catch (apiErr) {
          const msg = String(apiErr?.message || '');
          if (/calendar_create_failed|404|501|not_found|migration/i.test(msg)) {
            throw new Error(
              'Persistent manual calendar requires the local tenant_calendar_events migration (b68e70d). Demo mode stores entries in this browser session only.',
            );
          }
          throw apiErr;
        }
      } else {
        await saveDemoManualEvent(mode, event, payload);
      }
      dlg.close();
      onSaved?.();
    } catch (e) {
      err.textContent = e?.message || 'Save failed';
      err.hidden = false;
    }
  });
  if (typeof dlg.showModal === 'function') dlg.showModal();
}

export function renderManualEventActions(event) {
  if (event?.eventSource !== 'manual' || !event?.editable) return '';
  return `<div class="ri-reg-cal-manual-actions">
    <button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-ri-cal-manual-edit data-manual-id="${esc(event.manualEventId)}">Edit</button>
    <button type="button" class="ri-ds-btn ri-ds-btn--tertiary" data-ri-cal-manual-delete data-manual-id="${esc(event.manualEventId)}">Delete</button>
  </div>`;
}

export function bindManualCalendarActions(root, { getEvents, reload }) {
  root.addEventListener('click', async (ev) => {
    const editBtn = ev.target.closest('[data-ri-cal-manual-edit]');
    const delBtn = ev.target.closest('[data-ri-cal-manual-delete]');
    if (editBtn && root.contains(editBtn)) {
      const id = editBtn.getAttribute('data-manual-id');
      const events = getEvents() || [];
      const hit = events.find((e) => e.manualEventId === id || e.id === `CAL-M-${id}`);
      if (!hit) return;
      openManualCalendarDialog({
        mode: 'edit',
        event: {
          title: hit.title,
          description: hit.description,
          date: hit.date,
          ownerUserId: hit.ownerUserId,
          linkedRecordType: hit.linkedRecordType,
          linkedRecordId: hit.linkedRecordId,
          manualEventId: hit.manualEventId || id,
        },
        onSaved: reload,
      });
    }
    if (delBtn && root.contains(delBtn)) {
      const id = delBtn.getAttribute('data-manual-id');
      if (!id || !window.confirm('Delete this manual calendar event?')) return;
      try {
        if (isConnectedBackendActive(getState())) await deleteManualCalendarEvent(id);
        else await deleteDemoManualEvent(id);
        reload?.();
      } catch (e) {
        window.alert(e?.message || 'Delete failed');
      }
    }
  });
}

export function calendarEventMetaLine(e) {
  const manual = e.eventSource === 'manual' ? manualEventBadge() : '';
  const derived = e.eventSource === 'derived' ? autoEventBadge() : '';
  return `${manual}${derived}`;
}

function buildNoteDialog({ defaultDate = '' } = {}) {
  return `<dialog class="ri-dialog ri-ds-modal" data-ri-cal-note-dialog aria-labelledby="ri-cal-note-title">
    <form method="dialog" class="ri-ds-modal" data-ri-cal-note-form>
      <h3 class="ri-ds-modal__title" id="ri-cal-note-title">Add note</h3>
      <p class="ri-dash-c1-muted">Notes are manual entries — not authoritative regulatory deadlines.</p>
      <label class="ri-ds-field">Title <input required name="title" class="ri-ds-input" maxlength="240" /></label>
      <label class="ri-ds-field">Date <input required type="date" name="event_date" class="ri-ds-input" value="${esc(defaultDate)}" /></label>
      <label class="ri-ds-field">Description <textarea name="description" class="ri-ds-input" rows="3"></textarea></label>
      <label class="ri-ds-field">Visibility
        <select name="visibility" class="ri-ds-input"><option value="personal">Personal</option><option value="organisation">Organisation</option></select>
      </label>
      <p class="ri-dash-c1-widget-error__msg" data-ri-cal-note-error hidden role="alert"></p>
      <div class="ri-ds-btn-row">
        ${tplBtn('Cancel', { variant: 'secondary', attrs: 'type="button" data-ri-cal-note-cancel' })}
        ${tplBtn('Save note', { variant: 'primary', attrs: 'type="submit"' })}
      </div>
    </form>
  </dialog>`;
}

function buildReminderDialog({ defaultDate = '' } = {}) {
  return `<dialog class="ri-dialog ri-ds-modal" data-ri-cal-reminder-dialog aria-labelledby="ri-cal-reminder-title">
    <form method="dialog" class="ri-ds-modal" data-ri-cal-reminder-form>
      <h3 class="ri-ds-modal__title" id="ri-cal-reminder-title">Add reminder</h3>
      <p class="ri-dash-c1-muted">Uses existing notification presets when tenant APIs are available.</p>
      <label class="ri-ds-field">Title <input required name="title" class="ri-ds-input" maxlength="240" /></label>
      <label class="ri-ds-field">Date <input required type="date" name="event_date" class="ri-ds-input" value="${esc(defaultDate)}" /></label>
      <label class="ri-ds-field">Time <input type="time" name="event_time" class="ri-ds-input" /></label>
      <label class="ri-ds-field">Reminders
        <select name="reminder_preset" class="ri-ds-input">
          ${reminderPresetOptions()
            .map((o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`)
            .join('')}
        </select>
      </label>
      <p class="ri-dash-c1-widget-error__msg" data-ri-cal-reminder-error hidden role="alert"></p>
      <div class="ri-ds-btn-row">
        ${tplBtn('Cancel', { variant: 'secondary', attrs: 'type="button" data-ri-cal-reminder-cancel' })}
        ${tplBtn('Save reminder', { variant: 'primary', attrs: 'type="submit"' })}
      </div>
    </form>
  </dialog>`;
}

function openNoteDialog({ defaultDate, onSaved }) {
  let dlg = document.querySelector('[data-ri-cal-note-dialog]');
  if (!dlg) {
    const w = document.createElement('div');
    w.innerHTML = buildNoteDialog();
    dlg = w.firstElementChild;
    document.body.appendChild(dlg);
  }
  dlg.innerHTML = buildNoteDialog({ defaultDate }).trim();
  const form = dlg.querySelector('[data-ri-cal-note-form]');
  const err = dlg.querySelector('[data-ri-cal-note-error]');
  dlg.querySelector('[data-ri-cal-note-cancel]')?.addEventListener('click', () => dlg.close());
  form?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    err.hidden = true;
    const fd = new FormData(form);
    const payload = {
      title: String(fd.get('title') || '').trim(),
      event_date: String(fd.get('event_date') || '').trim(),
      description: String(fd.get('description') || '').trim(),
      entry_kind: 'note',
      visibility: String(fd.get('visibility') || 'personal'),
    };
    try {
      if (isConnectedBackendActive(getState())) {
        await createManualCalendarEvent({ ...payload, event_type: 'NOTE' });
      } else {
        await saveDemoManualEvent('create', null, payload);
      }
      dlg.close();
      onSaved?.();
    } catch (e) {
      err.textContent = e?.message || 'Save failed';
      err.hidden = false;
    }
  });
  dlg.showModal?.();
}

function openReminderDialog({ defaultDate, onSaved }) {
  let dlg = document.querySelector('[data-ri-cal-reminder-dialog]');
  if (!dlg) {
    const w = document.createElement('div');
    w.innerHTML = buildReminderDialog();
    dlg = w.firstElementChild;
    document.body.appendChild(dlg);
  }
  dlg.innerHTML = buildReminderDialog({ defaultDate }).trim();
  const form = dlg.querySelector('[data-ri-cal-reminder-form]');
  const err = dlg.querySelector('[data-ri-cal-reminder-error]');
  dlg.querySelector('[data-ri-cal-reminder-cancel]')?.addEventListener('click', () => dlg.close());
  form?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    err.hidden = true;
    const fd = new FormData(form);
    const payload = {
      title: String(fd.get('title') || '').trim(),
      event_date: String(fd.get('event_date') || '').trim(),
      entry_kind: 'reminder',
      reminder_offsets_minutes: parseReminderPreset(fd.get('reminder_preset')),
      description: fd.get('event_time') ? `Reminder at ${fd.get('event_time')}` : null,
    };
    try {
      if (isConnectedBackendActive(getState())) {
        await createManualCalendarEvent({ ...payload, event_type: 'REMINDER' });
      } else {
        await saveDemoManualEvent('create', null, payload);
      }
      dlg.close();
      onSaved?.();
    } catch (e) {
      err.textContent = e?.message || 'Save failed';
      err.hidden = false;
    }
  });
  dlg.showModal?.();
}

export function bindCalendarAddMenu(root, { getSelectedDate, onSaved }) {
  if (root.dataset.riCalAddMenuBound === '1') return;
  root.dataset.riCalAddMenuBound = '1';
  root.addEventListener(
    'click',
    (ev) => {
    const btn = ev.target.closest('[data-ri-cal-add-menu]');
    if (!btn || !root.contains(btn)) return;
    ev.preventDefault();
    let menu =
      btn.nextElementSibling?.matches?.('.ri-cal-add-menu') ? btn.nextElementSibling : null;
    if (!menu) {
      menu = document.createElement('div');
      menu.className = 'ri-cal-add-menu ri-ds-menu__panel';
      menu.setAttribute('role', 'menu');
      menu.innerHTML = `<button type="button" class="ri-ds-menu__item" role="menuitem" data-ri-cal-add-kind="note">Add note</button>
        <button type="button" class="ri-ds-menu__item" role="menuitem" data-ri-cal-add-kind="event">Add event</button>
        <button type="button" class="ri-ds-menu__item" role="menuitem" data-ri-cal-add-kind="reminder">Add reminder</button>`;
      btn.insertAdjacentElement('afterend', menu);
    }
    const open = !menu.classList.contains('is-open');
    document.querySelectorAll('.ri-cal-add-menu.is-open').forEach((m) => m.classList.remove('is-open'));
    menu.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open) return;
    menu.querySelectorAll('[data-ri-cal-add-kind]').forEach((item) => {
      item.onclick = () => {
        menu.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
        const kind = item.getAttribute('data-ri-cal-add-kind');
        const date = getSelectedDate?.() || '';
        if (kind === 'note') openNoteDialog({ defaultDate: date, onSaved });
        else if (kind === 'reminder') openReminderDialog({ defaultDate: date, onSaved });
        else openManualCalendarDialog({ mode: 'create', defaultDate: date, onSaved });
      };
    });
    },
    true,
  );
  if (!root.dataset.riCalAddMenuDismissBound) {
    root.dataset.riCalAddMenuDismissBound = '1';
    document.addEventListener(
      'pointerdown',
      (ev) => {
        if (ev.target.closest('[data-ri-cal-add-menu]') || ev.target.closest('.ri-cal-add-menu')) return;
        document.querySelectorAll('.ri-cal-add-menu.is-open').forEach((m) => m.classList.remove('is-open'));
        root.querySelectorAll('[data-ri-cal-add-menu]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
      },
      true,
    );
  }
}

export { calendarEventHref };
