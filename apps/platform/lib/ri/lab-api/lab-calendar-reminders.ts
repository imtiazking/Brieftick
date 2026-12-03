import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { createTenantNotification } from '@/lib/ri/services/tenant-notifications';
import type { TenantCalendarEventRow } from '@/lib/ri/services/tenant-calendar-events';
import { expandManualEventsToLabCalendar } from '@/lib/ri/lab-api/lab-calendar-manual';

function minutesUntilEvent(eventDate: string, todayIso: string): number {
  const start = new Date(`${todayIso}T00:00:00.000Z`).getTime();
  const end = new Date(`${eventDate}T00:00:00.000Z`).getTime();
  return Math.round((end - start) / 60_000);
}

/**
 * Best-effort reminder fan-out for manual calendar events (idempotent per offset via reminders_delivered).
 * Requires tenant_notifications admin path; safe to call from GET calendar (throttled by delivered map).
 */
export async function processManualCalendarReminders(
  supabase: SupabaseClient,
  params: {
    organisationId: string;
    actorUserId: string;
    todayIso: string;
    rows: TenantCalendarEventRow[];
  },
): Promise<number> {
  let sent = 0;
  for (const row of params.rows) {
    const offsets = row.reminder_offsets_minutes || [];
    if (!offsets.length) continue;
    const recipient = row.owner_user_id || row.created_by_user_id;
    if (!recipient) continue;
    const occurrences = expandManualEventsToLabCalendar([row], {
      from: params.todayIso,
      to: params.todayIso,
    });
    const todayOccurrence = occurrences.find((o) => o.date === params.todayIso);
    const targetDate = todayOccurrence?.date ?? row.event_date;
    const minutesLeft = minutesUntilEvent(targetDate, params.todayIso);
    const delivered = (row.reminders_delivered ?? {}) as Record<string, string>;
    for (const offsetMin of offsets) {
      if (minutesLeft > offsetMin || minutesLeft < 0) continue;
      const key = `${targetDate}:${offsetMin}`;
      if (delivered[key]) continue;
      await createTenantNotification(supabase, {
        organisationId: params.organisationId,
        createdByUserId: params.actorUserId,
        recipientUserId: recipient,
        notificationType: 'DEADLINE',
        severity: offsetMin <= 60 ? 'HIGH' : 'MEDIUM',
        title: `Calendar reminder: ${row.title}`,
        message: row.description?.trim() || `Manual calendar event on ${targetDate}.`,
        entityType: 'tenant_calendar_event',
        entityId: row.id,
        linkPath: '/design-lab/regulatory-intelligence#/calendar',
        payload: { eventDate: targetDate, offsetMinutes: offsetMin, manual: true },
      });
      delivered[key] = new Date().toISOString();
      sent += 1;
      await supabase
        .from('tenant_calendar_events')
        .update({ reminders_delivered: delivered })
        .eq('id', row.id)
        .eq('organisation_id', params.organisationId);
    }
  }
  return sent;
}