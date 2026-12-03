import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { RiValidationError } from '@/lib/ri/errors';

export type TenantCalendarEventRow = {
  id: string;
  organisation_id: string;
  title: string;
  description: string | null;
  event_date: string;
  end_date: string | null;
  timezone: string;
  owner_user_id: string | null;
  entry_kind: 'note' | 'event' | 'reminder';
  visibility: 'personal' | 'organisation';
  linked_record_type: string | null;
  linked_record_id: string | null;
  recurrence_rule: unknown;
  reminder_offsets_minutes: number[];
  reminders_delivered: Record<string, unknown>;
  created_by_user_id: string;
  updated_by_user_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

const LINK_TYPES = new Set([
  'Publication',
  'Obligation',
  'Impact Assessment',
  'Action',
  'Regulatory Change',
]);

export function isManualCalendarEventId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

export function assertNotDerivedCalendarMutation(eventId: string) {
  if (eventId.startsWith('CAL-')) throw new RiValidationError('derived_calendar_immutable');
}

export async function listTenantCalendarEvents(
  supabase: SupabaseClient,
  organisationId: string,
  range: { from: string; to: string },
  viewerUserId?: string | null,
): Promise<TenantCalendarEventRow[]> {
  let q = supabase
    .from('tenant_calendar_events')
    .select('*')
    .eq('organisation_id', organisationId)
    .is('deleted_at', null)
    .lte('event_date', range.to)
    .or(`event_date.gte.${range.from},recurrence_rule.not.is.null`)
    .order('event_date', { ascending: true });
  if (viewerUserId) {
    q = q.or(
      `visibility.eq.organisation,created_by_user_id.eq.${viewerUserId},owner_user_id.eq.${viewerUserId}`,
    );
  }
  const { data, error } = await q;
  if (error) {
    if (error.code === '42P01') throw new Error('calendar_manual_events_migration_required');
    throw new Error(error.message);
  }
  return (data ?? []) as TenantCalendarEventRow[];
}

async function assertLinkedRecord(
  supabase: SupabaseClient,
  organisationId: string,
  recordType: string,
  recordId: string,
) {
  if (!LINK_TYPES.has(recordType)) throw new RiValidationError('invalid_linked_record_type');
  const tableByType: Record<string, string> = {
    Publication: 'regulatory_publications',
    Obligation: 'regulatory_obligations',
    'Impact Assessment': 'impact_assessments',
    Action: 'actions',
    'Regulatory Change': 'regulatory_changes',
  };
  const table = tableByType[recordType];
  const { data, error } = await supabase.from(table).select('id').eq('id', recordId).maybeSingle();
  if (error) throw new Error(error.message);
  if (recordType !== 'Publication') {
    const { data: orgRow } = await supabase.from(table).select('id').eq('id', recordId).eq('organisation_id', organisationId).maybeSingle();
    if (!orgRow) throw new RiValidationError('linked_record_not_in_tenant');
  } else if (!data) throw new RiValidationError('linked_record_not_found');
}

export async function createTenantCalendarEvent(
  supabase: SupabaseClient,
  params: {
    organisationId: string;
    userId: string;
    title: string;
    description?: string | null;
    eventDate: string;
    endDate?: string | null;
    ownerUserId?: string | null;
    linkedRecordType?: string | null;
    linkedRecordId?: string | null;
    recurrenceRule?: unknown;
    reminderOffsetsMinutes?: number[];
    entryKind?: 'note' | 'event' | 'reminder';
    visibility?: 'personal' | 'organisation';
  },
): Promise<TenantCalendarEventRow> {
  if (params.linkedRecordType && params.linkedRecordId) {
    await assertLinkedRecord(supabase, params.organisationId, params.linkedRecordType, params.linkedRecordId);
  }
  const { data, error } = await supabase
    .from('tenant_calendar_events')
    .insert({
      organisation_id: params.organisationId,
      title: params.title,
      description: params.description ?? null,
      event_date: params.eventDate,
      end_date: params.endDate ?? null,
      owner_user_id: params.ownerUserId ?? params.userId,
      entry_kind: params.entryKind ?? 'event',
      visibility: params.visibility ?? (params.entryKind === 'note' ? 'personal' : 'organisation'),
      linked_record_type: params.linkedRecordType ?? null,
      linked_record_id: params.linkedRecordId ?? null,
      recurrence_rule: params.recurrenceRule ?? null,
      reminder_offsets_minutes: params.reminderOffsetsMinutes ?? [],
      created_by_user_id: params.userId,
      updated_by_user_id: params.userId,
    })
    .select()
    .single();
  if (error) {
    if (error.code === '42P01') throw new Error('calendar_manual_events_migration_required');
    throw new Error(error.message);
  }
  return data as TenantCalendarEventRow;
}

export async function updateTenantCalendarEvent(
  supabase: SupabaseClient,
  params: {
    organisationId: string;
    userId: string;
    eventId: string;
    patch: Partial<{
      title: string;
      description: string | null;
      event_date: string;
      end_date: string | null;
      owner_user_id: string | null;
      linked_record_type: string | null;
      linked_record_id: string | null;
      recurrence_rule: unknown;
      reminder_offsets_minutes: number[];
    }>;
  },
): Promise<TenantCalendarEventRow> {
  assertNotDerivedCalendarMutation(params.eventId);
  if (params.patch.linked_record_type && params.patch.linked_record_id) {
    await assertLinkedRecord(supabase, params.organisationId, params.patch.linked_record_type, params.patch.linked_record_id);
  }
  const reschedule =
    'event_date' in params.patch || 'recurrence_rule' in params.patch || 'reminder_offsets_minutes' in params.patch;
  const updatePayload = {
    ...params.patch,
    updated_by_user_id: params.userId,
    updated_at: new Date().toISOString(),
    ...(reschedule ? { reminders_delivered: {} } : {}),
  };
  const { data, error } = await supabase
    .from('tenant_calendar_events')
    .update(updatePayload)
    .eq('id', params.eventId)
    .eq('organisation_id', params.organisationId)
    .is('deleted_at', null)
    .select()
    .single();
  if (error) throw new Error(error.message);
  if (!data) throw new RiValidationError('calendar_event_not_found');
  return data as TenantCalendarEventRow;
}

export async function softDeleteTenantCalendarEvent(
  supabase: SupabaseClient,
  organisationId: string,
  userId: string,
  eventId: string,
): Promise<void> {
  assertNotDerivedCalendarMutation(eventId);
  const { error } = await supabase
    .from('tenant_calendar_events')
    .update({ deleted_at: new Date().toISOString(), updated_by_user_id: userId })
    .eq('id', eventId)
    .eq('organisation_id', organisationId)
    .is('deleted_at', null);
  if (error) throw new Error(error.message);
}