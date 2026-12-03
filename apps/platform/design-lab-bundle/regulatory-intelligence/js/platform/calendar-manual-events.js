/**
 * RI-CAL-006–010 — manual calendar events (connected mode only).
 */
import { esc, badge, formatDate } from '../components.js';
import { getState } from '../store.js';
import { calendarEventHref, KIND_LABEL } from './connected-calendar.js';
import { tplBtn } from '../design-system/ops-layouts.js';
import { isConnectedBackendActive } from './connected-mode.js';
import { registerCalendarAddMenuRoot } from '../calendar-add-menu-delegation.js';
import { refreshConnectedDashboardCalendar } from './connected-catalogue.js';
import { calendarModalHead, openBodyCalendarDialog } from './calendar-modal-shell.js';

async function syncConnectedCalendarCache() {
  if (isConnectedBackendActive(getState())) await refreshConnectedDashboardCalendar(getState());
}

const DEMO_STORAGE_KEY = 'ri-cal-demo-manual-v1';

const LINK_TYPES = ['Publication', 'Obligation', 'Impact Assessment', 'Action', 'Regulatory Change'];

/** One delete operation in flight per manual event id (both surfaces). */
const calendarDeletesInFlight = new Set();

function calendarEntryKindLabels(hit) {
  const raw = hit?.entryKind || hit?.kind || 'event';
  if (raw === 'note') return { noun: 'note', deleteLabel: 'Delete note', headline: 'Delete note?' };
  if (raw === 'reminder') return { noun: 'reminder', deleteLabel: 'Delete reminder', headline: 'Delete reminder?' };
  return { noun: 'event', deleteLabel: 'Delete event', headline: 'Delete event?' };
}

function calendarEntryDisplayTitle(hit) {
  const t = String(hit?.title || '').trim();
  return t || 'Untitled';
}

function bindCalendarFormSubmitGuard(form, { err, saveLabel, onRun }) {
  if (!form || form.dataset.riCalSubmitBound === '1') return;
  form.dataset.riCalSubmitBound = '1';
  const submitBtn = form.querySelector('button[type="submit"]');
  const labelAtRest = saveLabel || submitBtn?.textContent?.trim() || 'Save';
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (form.dataset.riCalSaveInFlight === '1') return;
    if (err) err.hidden = true;
    form.dataset.riCalSaveInFlight = '1';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving…';
    }
    form.dataset.riCalClientCreateKey =
      form.dataset.riCalClientCreateKey || `cal-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    try {
      await onRun();
    } catch (e) {
      form.dataset.riCalSaveInFlight = '0';
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = labelAtRest;
      }
      if (err) {
        err.textContent = e?.message || 'Save failed';
        err.hidden = false;
      }
    }
  });
}

function openCalendarDeleteConfirm({ hit, deleteId, onConfirm, opener = null }) {
  const { headline, deleteLabel, noun } = calendarEntryKindLabels(hit);
  const titleText = esc(calendarEntryDisplayTitle(hit));
  const inner = `${calendarModalHead({ title: headline, titleId: 'ri-cal-delete-title' })}
    <div class="ri-cal-modal__body">
      <p class="ri-dash-c1-muted">Are you sure you want to delete “${titleText}”? This action cannot be undone.</p>
      <p class="ri-dash-c1-widget-error__msg" data-ri-cal-delete-error hidden role="alert"></p>
      <div class="ri-ds-btn-row ri-cal-modal__actions">
        ${tplBtn('Cancel', { variant: 'secondary', attrs: 'data-ri-cal-delete-cancel' })}
        ${tplBtn(deleteLabel, { variant: 'danger', attrs: 'data-ri-cal-delete-confirm' })}
      </div>
    </div>`;
  const dlg = openBodyCalendarDialog({
    dialogAttr: 'data-ri-cal-delete-dialog',
    innerHtml: inner,
    opener,
  });
  dlg.setAttribute('data-ri-cal-delete-kind', noun);
  const err = dlg.querySelector('[data-ri-cal-delete-error]');
  const confirmBtn = dlg.querySelector('[data-ri-cal-delete-confirm]');
  const confirmLabelAtRest = confirmBtn?.textContent?.trim() || deleteLabel;
  dlg.querySelector('[data-ri-cal-delete-cancel]')?.addEventListener('click', () => dlg.close());
  confirmBtn?.addEventListener('click', async () => {
    if (dlg.dataset.riCalDeleteInFlight === '1' || calendarDeletesInFlight.has(deleteId)) return;
    dlg.dataset.riCalDeleteInFlight = '1';
    calendarDeletesInFlight.add(deleteId);
    if (confirmBtn) {
      confirmBtn.disabled = true;
      confirmBtn.textContent = 'Deleting…';
    }
    if (err) err.hidden = true;
    try {
      await onConfirm();
      calendarDeletesInFlight.delete(deleteId);
      dlg.close();
    } catch (e) {
      dlg.dataset.riCalDeleteInFlight = '0';
      calendarDeletesInFlight.delete(deleteId);
      if (confirmBtn) {
        confirmBtn.disabled = false;
        confirmBtn.textContent = confirmLabelAtRest;
      }
      if (err) {
        err.textContent = e?.message || 'Delete failed';
        err.hidden = false;
      }
    }
  });
}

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

export function isDemoManualCalendarEventId(id) {
  return String(id || '').startsWith('CAL-M-DEMO-');
}

/** Resolve tenant/manual id from embedded calendar event ids. */
export function manualEventIdFromCalendarId(id) {
  const s = String(id || '');
  if (s.startsWith('CAL-M-DEMO-')) return s.slice('CAL-M-DEMO-'.length);
  if (s.startsWith('CAL-M-')) return s.slice('CAL-M-'.length);
  return null;
}

/** One copy of session demo manuals — drop stale CAL-M-DEMO rows from embedded JSON. */
export function mergeSessionDemoManualEvents(events) {
  const base = (events || []).filter((e) => !isDemoManualCalendarEventId(e?.id));
  return [...base, ...getDemoManualCalendarEvents()];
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
  const clean = { ...(payload || {}) };
  if (clean.id == null || clean.id === '') delete clean.id;
  if (mode === 'edit' && event?.manualEventId) {
    const idx = rows.findIndex((r) => r.id === event.manualEventId);
    if (idx >= 0) rows[idx] = { ...rows[idx], ...clean, id: event.manualEventId };
  } else {
    rows.push({ id: `demo-${Date.now()}`, ...clean });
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
  const title = mode === 'edit' ? 'Edit event' : 'Add event';
  return `${calendarModalHead({ title, titleId: 'ri-cal-manual-title' })}
    <form class="ri-cal-modal__form" data-ri-cal-manual-form aria-labelledby="ri-cal-manual-title">
      <p class="ri-dash-c1-muted">Manual entries are separate from auto-generated regulatory deadlines (Auto badge), which cannot be edited here.</p>
      <label class="ri-ds-field">Title <input required name="title" class="ri-ds-input" maxlength="500" value="${titleVal}" /></label>
      <label class="ri-ds-field">Start date <input required type="date" name="event_date" class="ri-ds-input" value="${dateVal}" /></label>
      <label class="ri-ds-field">End date <input type="date" name="end_date" class="ri-ds-input" value="${esc(event?.endDate || event?.end_date || '')}" /></label>
      <label class="ri-ds-field ri-ds-field--checkbox"><input type="checkbox" name="all_day" value="1" checked data-ri-cal-all-day /> All-day event</label>
      <label class="ri-ds-field">Description <textarea name="description" class="ri-ds-input" rows="3" maxlength="4000">${descVal}</textarea></label>
      <label class="ri-ds-field">Visibility
        <select name="visibility" class="ri-ds-input"><option value="organisation"${(event?.visibility || 'organisation') === 'organisation' ? ' selected' : ''}>Organisation</option><option value="personal"${event?.visibility === 'personal' ? ' selected' : ''}>Personal</option></select>
      </label>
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
      <div class="ri-ds-btn-row ri-cal-modal__actions">
        ${tplBtn('Cancel', { variant: 'secondary', attrs: 'data-ri-cal-manual-cancel' })}
        ${tplBtn(mode === 'edit' ? 'Save changes' : 'Save', { variant: 'primary', type: 'submit' })}
      </div>
    </form>`;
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
  const eventDate = String(fd.get('event_date') || '').trim();
  const endDateRaw = String(fd.get('end_date') || '').trim();
  const allDay = fd.get('all_day') === '1' || fd.get('all_day') === 'on';
  return {
    title: String(fd.get('title') || '').trim(),
    event_date: eventDate,
    end_date: endDateRaw || (allDay ? eventDate : null),
    description: String(fd.get('description') || '').trim() || null,
    owner_user_id: String(fd.get('owner_user_id') || '').trim() || null,
    visibility: String(fd.get('visibility') || 'organisation'),
    entry_kind: 'event',
    linked_record_type: linkedType || null,
    linked_record_id: linkedId || null,
    recurrence_rule: parseRecurrenceFromForm(fd),
    reminder_offsets_minutes: parseReminderPreset(fd.get('reminder_preset')),
  };
}

function bindAllDayToggle(form) {
  const allDay = form?.querySelector('[data-ri-cal-all-day]');
  const endInput = form?.querySelector('[name="end_date"]');
  if (!allDay || !endInput) return;
  const sync = () => {
    if (allDay.checked) {
      endInput.disabled = true;
      endInput.value = form.querySelector('[name="event_date"]')?.value || '';
    } else {
      endInput.disabled = false;
    }
  };
  allDay.addEventListener('change', sync);
  form.querySelector('[name="event_date"]')?.addEventListener('change', sync);
  sync();
}

export function openManualCalendarDialog({ mode, event, defaultDate, onSaved, opener = null }) {
  const dlg = openBodyCalendarDialog({
    dialogAttr: 'data-ri-cal-manual-dialog',
    innerHtml: buildManualEventDialog({ mode, event, defaultDate }),
    opener,
  });
  const form = dlg.querySelector('[data-ri-cal-manual-form]');
  const err = dlg.querySelector('[data-ri-cal-manual-error]');
  bindAllDayToggle(form);
  dlg.querySelector('[data-ri-cal-manual-cancel]')?.addEventListener('click', () => dlg.close());
  bindCalendarFormSubmitGuard(form, {
    err,
    saveLabel: mode === 'edit' ? 'Save changes' : 'Save',
    onRun: async () => {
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
      await syncConnectedCalendarCache();
      dlg.close();
      await onSaved?.();
    },
  });
}

export function renderManualEventActions(event) {
  if (event?.eventSource !== 'manual' || !event?.editable) return '';
  return `<div class="ri-reg-cal-manual-actions">
    <button type="button" class="ri-ds-btn ri-ds-btn--secondary" data-ri-cal-manual-edit data-manual-id="${esc(event.manualEventId)}">Edit</button>
    <button type="button" class="ri-ds-btn ri-ds-btn--tertiary" data-ri-cal-manual-delete data-manual-id="${esc(event.manualEventId)}">Delete</button>
  </div>`;
}

function resolveManualEventById(getEvents, id) {
  if (!id) return null;
  const events = getEvents?.() || [];
  let hit = events.find(
    (e) =>
      e.manualEventId === id ||
      e.id === `CAL-M-${id}` ||
      e.id === `CAL-M-DEMO-${id}` ||
      String(e.id || '').endsWith(`-${id}`),
  );
  if (!hit) {
    hit = getDemoManualCalendarEvents().find(
      (e) => e.manualEventId === id || e.id === `CAL-M-DEMO-${id}`,
    );
  }
  return hit || null;
}

export function bindManualCalendarActions(root, { getEvents, reload }) {
  if (root.dataset.riCalManualActionsBound === '1') return;
  root.dataset.riCalManualActionsBound = '1';
  const afterManualChange = async () => {
    await reload?.();
  };
  const onRootClick = async (ev) => {
    const clickTarget =
      ev.target instanceof Element ? ev.target : ev.target?.parentElement instanceof Element ? ev.target.parentElement : null;
    if (!clickTarget) return;
    const editBtn = clickTarget.closest('[data-ri-cal-manual-edit]');
    const delBtn = clickTarget.closest('[data-ri-cal-manual-delete]');
    if (editBtn && root.contains(editBtn)) {
      ev.preventDefault();
      ev.stopPropagation();
      const id = editBtn.getAttribute('data-manual-id');
      const hit = resolveManualEventById(getEvents, id);
      if (!hit) return;
      if (hit.entryKind === 'note' || hit.kind === 'note') {
        openNoteDialog({
          mode: 'edit',
          event: hit,
          defaultDate: hit.date,
          onSaved: afterManualChange,
          opener: editBtn,
        });
        return;
      }
      if (hit.entryKind === 'reminder' || hit.kind === 'reminder') {
        openReminderDialog({
          mode: 'edit',
          event: hit,
          defaultDate: hit.date,
          onSaved: afterManualChange,
          opener: editBtn,
        });
        return;
      }
      openManualCalendarDialog({
        mode: 'edit',
        event: {
          title: hit.title,
          description: hit.description,
          date: hit.date,
          endDate: hit.endDate || hit.end_date,
          visibility: hit.visibility,
          ownerUserId: hit.ownerUserId,
          linkedRecordType: hit.linkedRecordType,
          linkedRecordId: hit.linkedRecordId,
          manualEventId: hit.manualEventId || id,
        },
        onSaved: afterManualChange,
        opener: editBtn,
      });
    }
    if (delBtn && root.contains(delBtn)) {
      ev.preventDefault();
      ev.stopPropagation();
      const id = delBtn.getAttribute('data-manual-id');
      if (!id) return;
      const hit = resolveManualEventById(getEvents, id);
      const deleteId = hit?.manualEventId || id;
      if (calendarDeletesInFlight.has(deleteId)) return;
      openCalendarDeleteConfirm({
        hit: hit || { title: 'Manual entry', entryKind: 'event', kind: 'manual' },
        deleteId,
        opener: delBtn,
        onConfirm: async () => {
          if (isConnectedBackendActive(getState())) {
            await deleteManualCalendarEvent(deleteId);
            await syncConnectedCalendarCache();
          } else {
            await deleteDemoManualEvent(deleteId);
          }
          await afterManualChange();
        },
      });
    }
  };
  root.addEventListener('click', onRootClick, true);
}

export function calendarEventMetaLine(e) {
  const manual = e.eventSource === 'manual' ? manualEventBadge() : '';
  const derived = e.eventSource === 'derived' ? autoEventBadge() : '';
  return `${manual}${derived}`;
}

function buildNoteDialog({ mode = 'create', event = null, defaultDate = '' } = {}) {
  const titleVal = esc(event?.title || '');
  const dateVal = esc(event?.date || defaultDate || '');
  const descVal = esc(event?.description || '');
  const vis = event?.visibility || 'personal';
  const headTitle = mode === 'edit' ? 'Edit note' : 'Add note';
  const saveLabel = mode === 'edit' ? 'Save changes' : 'Save';
  return `${calendarModalHead({ title: headTitle, titleId: 'ri-cal-note-title' })}
    <form class="ri-cal-modal__form" data-ri-cal-note-form aria-labelledby="ri-cal-note-title">
      <p class="ri-dash-c1-muted">Notes are manual entries — not authoritative regulatory deadlines.</p>
      <label class="ri-ds-field">Title <input required name="title" class="ri-ds-input" maxlength="240" value="${titleVal}" /></label>
      <label class="ri-ds-field">Date <input required type="date" name="event_date" class="ri-ds-input" value="${dateVal}" /></label>
      <label class="ri-ds-field">Description <textarea name="description" class="ri-ds-input" rows="3">${descVal}</textarea></label>
      <label class="ri-ds-field">Visibility
        <select name="visibility" class="ri-ds-input"><option value="personal"${vis === 'personal' ? ' selected' : ''}>Personal</option><option value="organisation"${vis === 'organisation' ? ' selected' : ''}>Organisation</option></select>
      </label>
      <p class="ri-dash-c1-widget-error__msg" data-ri-cal-note-error hidden role="alert"></p>
      <div class="ri-ds-btn-row ri-cal-modal__actions">
        ${tplBtn('Cancel', { variant: 'secondary', attrs: 'data-ri-cal-note-cancel' })}
        ${tplBtn(saveLabel, { variant: 'primary', type: 'submit' })}
      </div>
    </form>`;
}

function buildReminderDialog({ mode = 'create', event = null, defaultDate = '' } = {}) {
  const titleVal = esc(event?.title || '');
  const dateVal = esc(event?.date || defaultDate || '');
  const timeMatch = String(event?.description || '').match(/Reminder at (\d{2}:\d{2})/);
  const timeVal = timeMatch ? esc(timeMatch[1]) : '';
  const headTitle = mode === 'edit' ? 'Edit reminder' : 'Add reminder';
  const saveLabel = mode === 'edit' ? 'Save changes' : 'Save';
  return `${calendarModalHead({ title: headTitle, titleId: 'ri-cal-reminder-title' })}
    <form class="ri-cal-modal__form" data-ri-cal-reminder-form aria-labelledby="ri-cal-reminder-title">
      <p class="ri-dash-c1-muted">Uses existing notification presets when tenant APIs are available.</p>
      <label class="ri-ds-field">Title <input required name="title" class="ri-ds-input" maxlength="240" value="${titleVal}" /></label>
      <label class="ri-ds-field">Date <input required type="date" name="event_date" class="ri-ds-input" value="${dateVal}" /></label>
      <label class="ri-ds-field">Time <input type="time" name="event_time" class="ri-ds-input" value="${timeVal}" /></label>
      <label class="ri-ds-field">Reminders
        <select name="reminder_preset" class="ri-ds-input">
          ${reminderPresetOptions()
            .map((o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`)
            .join('')}
        </select>
      </label>
      <p class="ri-dash-c1-widget-error__msg" data-ri-cal-reminder-error hidden role="alert"></p>
      <div class="ri-ds-btn-row ri-cal-modal__actions">
        ${tplBtn('Cancel', { variant: 'secondary', attrs: 'data-ri-cal-reminder-cancel' })}
        ${tplBtn(saveLabel, { variant: 'primary', type: 'submit' })}
      </div>
    </form>`;
}

export function openNoteDialog({ mode = 'create', event = null, defaultDate, onSaved, opener = null }) {
  const dlg = openBodyCalendarDialog({
    dialogAttr: 'data-ri-cal-note-dialog',
    innerHtml: buildNoteDialog({ mode, event, defaultDate }),
    opener,
  });
  const form = dlg.querySelector('[data-ri-cal-note-form]');
  const err = dlg.querySelector('[data-ri-cal-note-error]');
  dlg.querySelector('[data-ri-cal-note-cancel]')?.addEventListener('click', () => dlg.close());
  bindCalendarFormSubmitGuard(form, {
    err,
    saveLabel: mode === 'edit' ? 'Save changes' : 'Save',
    onRun: async () => {
      const fd = new FormData(form);
      const payload = {
        title: String(fd.get('title') || '').trim(),
        event_date: String(fd.get('event_date') || '').trim(),
        description: String(fd.get('description') || '').trim(),
        entry_kind: 'note',
        visibility: String(fd.get('visibility') || 'personal'),
      };
      if (isConnectedBackendActive(getState())) {
        if (mode === 'edit' && event?.manualEventId) {
          await updateManualCalendarEvent(event.manualEventId, payload);
        } else {
          await createManualCalendarEvent({ ...payload, event_type: 'NOTE' });
        }
      } else {
        await saveDemoManualEvent(mode, event, payload);
      }
      await syncConnectedCalendarCache();
      dlg.close();
      await onSaved?.();
    },
  });
}

export function openReminderDialog({ mode = 'create', event = null, defaultDate, onSaved, opener = null }) {
  const dlg = openBodyCalendarDialog({
    dialogAttr: 'data-ri-cal-reminder-dialog',
    innerHtml: buildReminderDialog({ mode, event, defaultDate }),
    opener,
  });
  const form = dlg.querySelector('[data-ri-cal-reminder-form]');
  const err = dlg.querySelector('[data-ri-cal-reminder-error]');
  dlg.querySelector('[data-ri-cal-reminder-cancel]')?.addEventListener('click', () => dlg.close());
  bindCalendarFormSubmitGuard(form, {
    err,
    saveLabel: mode === 'edit' ? 'Save changes' : 'Save',
    onRun: async () => {
      const fd = new FormData(form);
      const payload = {
        title: String(fd.get('title') || '').trim(),
        event_date: String(fd.get('event_date') || '').trim(),
        entry_kind: 'reminder',
        reminder_offsets_minutes: parseReminderPreset(fd.get('reminder_preset')),
        description: fd.get('event_time') ? `Reminder at ${fd.get('event_time')}` : null,
      };
      if (isConnectedBackendActive(getState())) {
        if (mode === 'edit' && event?.manualEventId) {
          await updateManualCalendarEvent(event.manualEventId, payload);
        } else {
          await createManualCalendarEvent({ ...payload, event_type: 'REMINDER' });
        }
      } else {
        await saveDemoManualEvent(mode, event, payload);
      }
      await syncConnectedCalendarCache();
      dlg.close();
      await onSaved?.();
    },
  });
}

export function bindCalendarAddMenu(root, opts) {
  registerCalendarAddMenuRoot(root, opts);
}

export { calendarEventHref };
