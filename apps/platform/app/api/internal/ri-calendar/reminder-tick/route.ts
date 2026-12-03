import { NextResponse } from 'next/server';
import {
  assertCalendarReminderCronSecret,
  runCalendarReminderSchedulerTick,
} from '@/lib/ri/calendar/calendar-reminder-scheduler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

function extractBearer(request: Request): string | null {
  const h = request.headers.get('authorization');
  if (!h?.startsWith('Bearer ')) return null;
  return h.slice(7).trim();
}

export async function GET(request: Request) {
  return handleTick(request);
}

export async function POST(request: Request) {
  return handleTick(request);
}

async function handleTick(request: Request) {
  const dryRun = new URL(request.url).searchParams.get('dryRun') === '1';
  const secret = extractBearer(request);
  try {
    assertCalendarReminderCronSecret(secret);
    if (dryRun) {
      return NextResponse.json({
        ok: true,
        dryRun: true,
        path: '/api/internal/ri-calendar/reminder-tick',
        note: 'Authorised. POST without dryRun to process reminders.',
      });
    }
    const result = await runCalendarReminderSchedulerTick({ cronSecretFromRequest: secret ?? undefined });
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'calendar_reminder_tick_failed';
    const status =
      message === 'calendar_reminder_unauthorized'
        ? 401
        : message === 'calendar_reminder_cron_secret_missing_or_weak' ||
            message === 'calendar_manual_events_migration_required'
          ? 503
          : 500;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}