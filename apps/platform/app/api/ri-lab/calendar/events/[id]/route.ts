import { NextResponse } from 'next/server';
import { requireRiContext } from '@/lib/ri/context';
import { labApiErrorResponse } from '@/lib/ri/lab-api/errors';
import { parseLabCalendarEventPatchBody } from '@/lib/ri/lab-api/lab-calendar-event-write';
import { manualRowToLabEvent } from '@/lib/ri/lab-api/lab-calendar-manual';
import { assertLabCalendarWritesEnabled } from '@/lib/ri/lab-api/lab-connected-writes';
import {
  isManualCalendarEventId,
  softDeleteTenantCalendarEvent,
  updateTenantCalendarEvent,
} from '@/lib/ri/services/tenant-calendar-events';
import { RiValidationError } from '@/lib/ri/errors';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

/** PATCH /api/ri-lab/calendar/events/:id — RI-CAL-007 */
export async function PATCH(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    if (!isManualCalendarEventId(id)) throw new RiValidationError('derived_calendar_immutable');
    const ctx = await requireRiContext('calendar:write');
    assertLabCalendarWritesEnabled(ctx.role);
    const patch = parseLabCalendarEventPatchBody(await request.json());
    const row = await updateTenantCalendarEvent(ctx.supabase, {
      organisationId: ctx.organisationId,
      userId: ctx.userId,
      eventId: id,
      patch,
    });
    const event = manualRowToLabEvent(row, row.event_date, `CAL-M-${row.id}`);
    return NextResponse.json({ ok: true, event, manualEvent: row });
  } catch (err) {
    return labApiErrorResponse(err);
  }
}

/** DELETE /api/ri-lab/calendar/events/:id — RI-CAL-007 soft delete */
export async function DELETE(_request: Request, { params }: Params) {
  try {
    const { id } = await params;
    if (!isManualCalendarEventId(id)) throw new RiValidationError('derived_calendar_immutable');
    const ctx = await requireRiContext('calendar:write');
    assertLabCalendarWritesEnabled(ctx.role);
    await softDeleteTenantCalendarEvent(ctx.supabase, ctx.organisationId, ctx.userId, id);
    return NextResponse.json({ ok: true, deleted: true });
  } catch (err) {
    return labApiErrorResponse(err);
  }
}