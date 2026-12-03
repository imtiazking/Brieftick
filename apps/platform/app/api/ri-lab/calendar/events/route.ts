import { NextResponse } from 'next/server';
import { requireRiContext } from '@/lib/ri/context';
import { labApiErrorResponse } from '@/lib/ri/lab-api/errors';
import { parseLabCalendarEventCreateBody } from '@/lib/ri/lab-api/lab-calendar-event-write';
import { manualRowToLabEvent } from '@/lib/ri/lab-api/lab-calendar-manual';
import { assertLabCalendarWritesEnabled } from '@/lib/ri/lab-api/lab-connected-writes';
import { createTenantCalendarEvent } from '@/lib/ri/services/tenant-calendar-events';

export const dynamic = 'force-dynamic';

/** POST /api/ri-lab/calendar/events — RI-CAL-006 manual event creation */
export async function POST(request: Request) {
  try {
    const ctx = await requireRiContext('calendar:write');
    assertLabCalendarWritesEnabled(ctx.role);
    const body = parseLabCalendarEventCreateBody(await request.json());
    const row = await createTenantCalendarEvent(ctx.supabase, {
      organisationId: ctx.organisationId,
      userId: ctx.userId,
      title: body.title,
      description: body.description,
      eventDate: body.eventDate,
      endDate: body.endDate,
      ownerUserId: body.ownerUserId,
      linkedRecordType: body.linkedRecordType,
      linkedRecordId: body.linkedRecordId,
      recurrenceRule: body.recurrenceRule,
      reminderOffsetsMinutes: body.reminderOffsetsMinutes,
      entryKind: body.entryKind,
      visibility: body.visibility,
    });
    const event = manualRowToLabEvent(row, row.event_date, `CAL-M-${row.id}`);
    return NextResponse.json({ ok: true, event, manualEvent: row }, { status: 201 });
  } catch (err) {
    return labApiErrorResponse(err);
  }
}