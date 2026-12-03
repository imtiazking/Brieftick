import { NextResponse } from 'next/server';
import { requireRiContext } from '@/lib/ri/context';
import { labApiErrorResponse } from '@/lib/ri/lab-api/errors';
import {
  buildLabCalendar,
  parseCalendarWindow,
  resolveCalendarApiRange,
} from '@/lib/ri/lab-api/lab-calendar';
import {
  expandManualEventsToLabCalendar,
  isOperationalUatHarnessCalendarRow,
  mergeDerivedAndManualEvents,
} from '@/lib/ri/lab-api/lab-calendar-manual';
import { emptyLabScopeMeta, mergeExcluded, parseLabDataScope } from '@/lib/ri/lab-api/lab-data-scope';
import { listImpactAssessments } from '@/lib/ri/services/impact';
import { listObligations } from '@/lib/ri/services/obligations';
import { listRiActions } from '@/lib/ri/services/ri-actions';
import { listTenantCalendarEvents } from '@/lib/ri/services/tenant-calendar-events';

export const dynamic = 'force-dynamic';

/**
 * GET /api/ri-lab/calendar?window=30|90|180|365&dataScope=operational|all
 * Tenant regulatory calendar: obligation effective/due dates, impact assessment due dates, action due dates, plus
 * catalogue publication dates (effective, consultation deadline, published). Tenant rows are RLS-scoped; the data
 * scope only partitions them by provenance, exactly as every other Design Lab register.
 */
export async function GET(request: Request) {
  try {
    const ctx = await requireRiContext('calendar:read');
    const url = new URL(request.url);
    const scope = parseLabDataScope(url);
    const window = parseCalendarWindow(url.searchParams.get('window'));
    const range = resolveCalendarApiRange(window);

    const [pubsRes, obligations, impacts, actions] = await Promise.all([
      ctx.supabase
        .from('regulatory_publications')
        .select('id, title, publication_date, effective_date, consultation_deadline')
        .limit(400),
      listObligations(ctx.supabase, ctx.organisationId),
      listImpactAssessments(ctx.supabase, ctx.organisationId),
      listRiActions(ctx.supabase, ctx.organisationId),
    ]);
    if (pubsRes.error) throw new Error(pubsRes.error.message);

    const calendar = buildLabCalendar(
      {
        publications: (pubsRes.data ?? []) as Array<Record<string, unknown> & { id: string }>,
        obligations: obligations as unknown as Array<Record<string, unknown> & { id: string }>,
        impacts: impacts as unknown as Array<Record<string, unknown> & { id: string }>,
        actions: actions as unknown as Array<Record<string, unknown> & { id: string }>,
      },
      {
        organisationId: ctx.organisationId,
        scope,
        from: range.from,
        to: range.to,
        window,
      },
    );

    let manualMerged = calendar.events;
    let manualCount = 0;
    try {
      const manualRange = { from: range.from, to: range.to };
      const manualRowsAll = await listTenantCalendarEvents(
        ctx.supabase,
        ctx.organisationId,
        manualRange,
        ctx.userId,
      );
      const manualRows =
        scope === 'operational'
          ? manualRowsAll.filter((row) => !isOperationalUatHarnessCalendarRow(row))
          : manualRowsAll;
      manualCount = manualRows.length;
      const manualEvents = expandManualEventsToLabCalendar(manualRows, manualRange);
      manualMerged = mergeDerivedAndManualEvents(calendar.events, manualEvents);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (!message.includes('calendar_manual_events_migration_required')) throw err;
    }

    const scopeMeta = emptyLabScopeMeta(scope);
    if (scope === 'operational') {
      mergeExcluded(scopeMeta, 'calendarUatAuthorised', calendar.provenance.uatAuthorised);
      manualMerged = manualMerged.filter((e) => {
        if (e.dataProvenance === 'uat_authorised') return false;
        if (
          e.eventSource === 'manual' &&
          isOperationalUatHarnessCalendarRow({ title: e.title, description: e.description })
        )
          return false;
        return true;
      });
    }
    return NextResponse.json({
      ok: true,
      tenantScope: true,
      ...scopeMeta,
      window: calendar.window,
      from: calendar.from,
      to: calendar.to,
      total: manualMerged.length,
      events: manualMerged,
      calendarProvenance: calendar.provenance,
      manualEventDefinitions: manualCount,
    });
  } catch (err) {
    return labApiErrorResponse(err);
  }
}
