import 'server-only';

import { forwardWindowEnd } from '@/lib/ri/lab-compat/date-window.mjs';
import type { LabCalendarEvent } from '@/lib/ri/lab-api/lab-calendar';
import type { TenantCalendarEventRow } from '@/lib/ri/services/tenant-calendar-events';

export type ManualRecurrenceRule = {
  freq: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
  interval?: number;
  until?: string;
  count?: number;
};

export function parseRecurrenceRule(raw: unknown): ManualRecurrenceRule | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const freq = r.freq;
  if (freq !== 'DAILY' && freq !== 'WEEKLY' && freq !== 'MONTHLY' && freq !== 'YEARLY') return null;
  const interval = Number(r.interval ?? 1);
  const until = typeof r.until === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.until) ? r.until : undefined;
  const count = typeof r.count === 'number' && r.count > 0 && r.count <= 366 ? r.count : undefined;
  return { freq, interval: Number.isFinite(interval) && interval > 0 ? Math.min(interval, 52) : 1, until, count };
}

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function addMonths(iso: string, n: number): string {
  const [y, m] = iso.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  const startDay = Number(iso.slice(8, 10));
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  const day = Math.min(startDay, lastDay);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function addYears(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${y + n}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Expand manual events (incl. recurrence) into Lab calendar rows within [from, to]. */
export function expandManualEventsToLabCalendar(
  rows: TenantCalendarEventRow[],
  range: { from: string; to: string },
): LabCalendarEvent[] {
  const out: LabCalendarEvent[] = [];
  for (const row of rows) {
    const rule = parseRecurrenceRule(row.recurrence_rule);
    const dates: string[] = [];
    if (!rule) {
      if (row.event_date >= range.from && row.event_date <= range.to) dates.push(row.event_date);
    } else {
      let cursor = row.event_date;
      let n = 0;
      const max = rule.count ?? 366;
      while (cursor <= range.to && n < max) {
        if (cursor >= range.from) dates.push(cursor);
        n += 1;
        if (rule.until && cursor >= rule.until) break;
        if (rule.freq === 'DAILY') cursor = addDays(cursor, rule.interval ?? 1);
        else if (rule.freq === 'WEEKLY') cursor = addDays(cursor, 7 * (rule.interval ?? 1));
        else if (rule.freq === 'MONTHLY') cursor = addMonths(cursor, rule.interval ?? 1);
        else cursor = addYears(cursor, rule.interval ?? 1);
        if (!rule.until && !rule.count && cursor > range.to) break;
      }
    }
    for (const date of dates) {
      const occurrenceId = rule ? `CAL-M-${row.id}-${date}` : `CAL-M-${row.id}`;
      out.push(manualRowToLabEvent(row, date, occurrenceId));
    }
  }
  return out;
}

export function manualRowToLabEvent(
  row: TenantCalendarEventRow,
  date: string,
  id: string,
): LabCalendarEvent & {
  eventSource: 'manual';
  editable: boolean;
  manualEventId: string;
  description?: string | null;
  ownerUserId?: string | null;
  linkedRecordType?: string | null;
  linkedRecordId?: string | null;
  recurrenceRule?: ManualRecurrenceRule | null;
} {
  const linkNote = row.linked_record_type && row.linked_record_id ? ` · linked ${row.linked_record_type}` : '';
  const kind =
    row.entry_kind === 'note' ? 'note' : row.entry_kind === 'reminder' ? 'reminder' : 'manual';
  return {
    id,
    date,
    kind,
    title: row.title + linkNote,
    recordId: row.linked_record_id ?? row.id,
    recordType: row.linked_record_type ?? 'Manual Event',
    dataProvenance: 'operational',
    status: null,
    eventSource: 'manual',
    editable: true,
    manualEventId: row.id,
    description: row.description,
    ownerUserId: row.owner_user_id,
    entryKind: row.entry_kind,
    visibility: row.visibility,
    linkedRecordType: row.linked_record_type,
    linkedRecordId: row.linked_record_id,
    recurrenceRule: parseRecurrenceRule(row.recurrence_rule),
  };
}

/** Authorised synthetic calendar harness rows — excluded from operational feed (DB rows preserved). */
export function isOperationalUatHarnessCalendarRow(row: {
  title?: string | null;
  description?: string | null;
}): boolean {
  const title = String(row.title ?? '').trim();
  const description = String(row.description ?? '').trim();
  if (/^\[(CAL-UAT|CAL-SYNC|CAL-REM-UAT|CAL-LIFE)/i.test(title)) return true;
  if (/\[(CAL-UAT|CAL-SYNC|CAL-REM-UAT|CAL-LIFE)/i.test(description)) return true;
  if (/\bUAT harness\b/i.test(description)) return true;
  if (/\bauthorised UAT acceptance\b/i.test(description)) return true;
  if (/\bConnected lifecycle\b/i.test(description)) return true;
  if (/\bMANUAL-ACCEPT\b/i.test(description)) return true;
  return false;
}

/** @deprecated use isOperationalUatHarnessCalendarRow */
export function isOperationalUatHarnessCalendarTitle(title: string | null | undefined): boolean {
  return isOperationalUatHarnessCalendarRow({ title });
}

export function mergeDerivedAndManualEvents(
  derived: LabCalendarEvent[],
  manual: LabCalendarEvent[],
): LabCalendarEvent[] {
  const merged = [
    ...derived.map((e) => ({ ...e, eventSource: 'derived' as const, editable: false })),
    ...manual,
  ];
  merged.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  return merged;
}

export function calendarRangeFromWindow(from: string, window: number) {
  return { from, to: forwardWindowEnd(from, window) };
}