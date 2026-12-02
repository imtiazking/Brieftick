import 'server-only';

import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { expandManualEventsToLabCalendar } from '@/lib/ri/lab-api/lab-calendar-manual';
import { createTenantNotification } from '@/lib/ri/services/tenant-notifications';
import type { TenantCalendarEventRow } from '@/lib/ri/services/tenant-calendar-events';

const MIN_CRON_SECRET_LEN = 24;

export function assertCalendarReminderCronSecret(provided: string | null | undefined): void {
  const expected = process.env.CRON_SECRET?.trim();
  if (!expected || expected.length < MIN_CRON_SECRET_LEN) {
    throw new Error('calendar_reminder_cron_secret_missing_or_weak');
  }
  if (!provided || provided !== expected) throw new Error('calendar_reminder_unauthorized');
}

export function calendarDateInTimezone(timezone: string, ref = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(ref);
  } catch {
    return ref.toISOString().slice(0, 10);
  }
}

function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Day-granularity reminder due date (offsets should be multiples of 1440 for hourly precision use finer cron). */
export function reminderDueDateForOffset(eventDateIso: string, offsetMinutes: number): string {
  const days = Math.floor(offsetMinutes / 1440);
  return addDaysIso(eventDateIso, -days);
}

export function shouldDeliverReminderToday(
  todayIso: string,
  occurrenceDateIso: string,
  offsetMinutes: number,
): boolean {
  return reminderDueDateForOffset(occurrenceDateIso, offsetMinutes) === todayIso;
}

export async function processManualCalendarRemindersForOrganisation(
  supabase: ReturnType<typeof createSupabaseAdminClient>,
  params: {
    organisationId: string;
    systemActorUserId: string;
    rows: TenantCalendarEventRow[];
    horizonDays?: number;
  },
): Promise<number> {
  if (!supabase) return 0;
  let sent = 0;
  const horizon = params.horizonDays ?? 370;
  for (const row of params.rows) {
    if (row.deleted_at) continue;
    const offsets = row.reminder_offsets_minutes || [];
    if (!offsets.length) continue;
    const recipient = row.owner_user_id || row.created_by_user_id;
    if (!recipient) continue;
    const tz = row.timezone || 'Europe/London';
    const todayIso = calendarDateInTimezone(tz);
    const rangeTo = addDaysIso(todayIso, horizon);
    const occurrences = expandManualEventsToLabCalendar([row], { from: todayIso, to: rangeTo });
    const delivered = { ...(row.reminders_delivered ?? {}) } as Record<string, string>;
    let dirty = false;
    for (const occ of occurrences) {
      for (const offsetMin of offsets) {
        if (!shouldDeliverReminderToday(todayIso, occ.date, offsetMin)) continue;
        const key = `${occ.date}:${offsetMin}`;
        if (delivered[key]) continue;
        await createTenantNotification(supabase, {
          organisationId: params.organisationId,
          createdByUserId: params.systemActorUserId,
          recipientUserId: recipient,
          notificationType: 'CALENDAR_REMINDER',
          severity: offsetMin <= 1440 ? 'HIGH' : 'MEDIUM',
          title: `Calendar reminder: ${row.title}`,
          message: row.description?.trim() || `Manual calendar event on ${occ.date} (${tz}).`,
          entityType: 'tenant_calendar_event',
          entityId: row.id,
          linkPath: '/design-lab/regulatory-intelligence#/calendar',
          payload: { eventDate: occ.date, offsetMinutes: offsetMin, timezone: tz, manual: true },
        });
        delivered[key] = new Date().toISOString();
        sent += 1;
        dirty = true;
      }
    }
    if (dirty) {
      await supabase
        .from('tenant_calendar_events')
        .update({ reminders_delivered: delivered })
        .eq('id', row.id)
        .eq('organisation_id', params.organisationId);
    }
  }
  return sent;
}

export async function runCalendarReminderSchedulerTick(opts: { cronSecretFromRequest?: string }): Promise<{
  ok: true;
  organisations: number;
  eventsScanned: number;
  notificationsSent: number;
  todaySamples: string[];
}> {
  assertCalendarReminderCronSecret(opts.cronSecretFromRequest);
  const admin = createSupabaseAdminClient();
  if (!admin) throw new Error('calendar_reminder_admin_unavailable');

  const systemActor = process.env.FORGENIQ_CALENDAR_REMINDER_ACTOR_USER_ID?.trim() || 'system-calendar-reminder';

  const { data: rows, error } = await admin
    .from('tenant_calendar_events')
    .select('*')
    .is('deleted_at', null);
  if (error) {
    if (error.code === '42P01') throw new Error('calendar_manual_events_migration_required');
    throw new Error(error.message);
  }

  const byOrg = new Map<string, TenantCalendarEventRow[]>();
  for (const row of (rows ?? []) as TenantCalendarEventRow[]) {
    const list = byOrg.get(row.organisation_id) ?? [];
    list.push(row);
    byOrg.set(row.organisation_id, list);
  }

  let notificationsSent = 0;
  const todaySamples = new Set<string>();
  for (const [organisationId, orgRows] of byOrg) {
    const sampleTz = orgRows[0]?.timezone || 'Europe/London';
    todaySamples.add(`${organisationId.slice(0, 8)}…=${calendarDateInTimezone(sampleTz)}`);
    notificationsSent += await processManualCalendarRemindersForOrganisation(admin, {
      organisationId,
      systemActorUserId: systemActor,
      rows: orgRows,
    });
  }

  return {
    ok: true,
    organisations: byOrg.size,
    eventsScanned: rows?.length ?? 0,
    notificationsSent,
    todaySamples: [...todaySamples].slice(0, 5),
  };
}