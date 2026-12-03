import 'server-only';

import { RiValidationError } from '@/lib/ri/errors';
import { parseRecurrenceRule } from '@/lib/ri/lab-api/lab-calendar-manual';
import { parseOptionalDate, parseOptionalText, parseRequiredText } from '@/lib/ri/validation';

const LINK_TYPES = new Set([
  'Publication',
  'Obligation',
  'Impact Assessment',
  'Action',
  'Regulatory Change',
]);

function parseReminderOffsets(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((v) => Number(v))
    .filter((n) => Number.isFinite(n) && n >= 0 && n <= 60 * 24 * 365)
    .slice(0, 8);
}

export function parseLabCalendarEventCreateBody(body: unknown) {
  if (!body || typeof body !== 'object') throw new RiValidationError('invalid_body');
  const raw = body as Record<string, unknown>;
  const title = parseRequiredText(raw.title, 'title', 500);
  const eventDate = parseOptionalDate(raw.event_date);
  if (!eventDate) throw new RiValidationError('event_date_required');
  const endDate = parseOptionalDate(raw.end_date);
  const description = parseOptionalText(raw.description, 4000);
  const ownerUserId = parseOptionalText(raw.owner_user_id, 128);
  let linkedRecordType = parseOptionalText(raw.linked_record_type, 64);
  let linkedRecordId = parseOptionalText(raw.linked_record_id, 64);
  if (linkedRecordType && !LINK_TYPES.has(linkedRecordType)) throw new RiValidationError('invalid_linked_record_type');
  if ((linkedRecordType && !linkedRecordId) || (!linkedRecordType && linkedRecordId)) {
    throw new RiValidationError('linked_record_incomplete');
  }
  if (!linkedRecordType) {
    linkedRecordType = null;
    linkedRecordId = null;
  }
  const recurrenceRule = raw.recurrence_rule === null || raw.recurrence_rule === undefined ? null : parseRecurrenceRule(raw.recurrence_rule);
  if (raw.recurrence_rule != null && !recurrenceRule) throw new RiValidationError('invalid_recurrence_rule');
  const entryKindRaw = (
    parseOptionalText(raw.entry_kind, 32) ||
    parseOptionalText(raw.event_type, 32) ||
    ''
  ).toLowerCase();
  let entryKind: 'note' | 'event' | 'reminder' = 'event';
  if (entryKindRaw === 'note' || entryKindRaw === 'reminder') entryKind = entryKindRaw;
  else if (entryKindRaw === 'event' || entryKindRaw === 'manual') entryKind = 'event';
  const visibilityRaw = parseOptionalText(raw.visibility, 32);
  let visibility: 'personal' | 'organisation' = entryKind === 'note' ? 'personal' : 'organisation';
  if (visibilityRaw === 'personal' || visibilityRaw === 'organisation') visibility = visibilityRaw;

  return {
    title,
    description,
    eventDate,
    endDate,
    ownerUserId,
    linkedRecordType,
    linkedRecordId,
    recurrenceRule,
    reminderOffsetsMinutes: parseReminderOffsets(raw.reminder_offsets_minutes),
    entryKind,
    visibility,
  };
}

export function parseLabCalendarEventPatchBody(body: unknown) {
  if (!body || typeof body !== 'object') throw new RiValidationError('invalid_body');
  const raw = body as Record<string, unknown>;
  const patch: Record<string, unknown> = {};
  if ('title' in raw) patch.title = parseRequiredText(raw.title, 'title', 500);
  if ('description' in raw) patch.description = raw.description === null ? null : parseOptionalText(raw.description, 4000);
  if ('event_date' in raw) {
    const d = parseOptionalDate(raw.event_date);
    if (!d) throw new RiValidationError('event_date_required');
    patch.event_date = d;
  }
  if ('end_date' in raw) patch.end_date = raw.end_date === null ? null : parseOptionalDate(raw.end_date);
  if ('owner_user_id' in raw) patch.owner_user_id = raw.owner_user_id === null ? null : parseOptionalText(raw.owner_user_id, 128);
  if ('linked_record_type' in raw || 'linked_record_id' in raw) {
    const t = parseOptionalText(raw.linked_record_type, 64);
    const id = parseOptionalText(raw.linked_record_id, 64);
    if (t && !LINK_TYPES.has(t)) throw new RiValidationError('invalid_linked_record_type');
    patch.linked_record_type = t;
    patch.linked_record_id = id;
  }
  if ('recurrence_rule' in raw) {
    patch.recurrence_rule = raw.recurrence_rule === null ? null : parseRecurrenceRule(raw.recurrence_rule);
  }
  if ('reminder_offsets_minutes' in raw) patch.reminder_offsets_minutes = parseReminderOffsets(raw.reminder_offsets_minutes);
  if (!Object.keys(patch).length) throw new RiValidationError('missing_patch_fields');
  return patch as Parameters<typeof import('@/lib/ri/services/tenant-calendar-events').updateTenantCalendarEvent>[1]['patch'];
}