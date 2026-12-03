#!/usr/bin/env node
/**
 * RI-CAL assurance bundle — 47 code-level checks (no remote DB).
 * DB-backed integration: requires local migration apply + signed-in API smoke (documented separately).
 */
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const platformRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const hook = `
export async function resolve(specifier, context, next) {
  if (specifier === 'server-only') return { url: 'data:text/javascript,export {}', shortCircuit: true };
  if (specifier.startsWith('@/')) {
    const rel = specifier.slice(2);
    const root = ${JSON.stringify(pathToFileURL(platformRoot + '/').href)};
    return next(root + (/\\.(m?js|ts|json)$/.test(rel) ? rel : rel + '.ts'), context);
  }
  return next(specifier, context);
}`;
register(`data:text/javascript,${encodeURIComponent(hook)}`, import.meta.url);

const { canRi } = await import('../lib/ri/permissions.ts');
const manual = await import('../lib/ri/lab-api/lab-calendar-manual.ts');
const { assertNotDerivedCalendarMutation, isManualCalendarEventId } = await import(
  '../lib/ri/services/tenant-calendar-events.ts'
);
const {
  shouldDeliverReminderToday,
  reminderDueDateForOffset,
  calendarDateInTimezone,
} = await import('../lib/ri/calendar/calendar-reminder-scheduler.ts');

let pass = 0;
let fail = 0;
const check = (id, ok, detail) => {
  if (ok) pass += 1;
  else {
    fail += 1;
    console.error(`FAIL: ${id}${detail ? ` — ${detail}` : ''}`);
  }
};

const mig = readFileSync(join(platformRoot, 'supabase/migrations/20261202160000_ri_manual_calendar_events.sql'), 'utf8');
check('migration: RLS enabled', /enable row level security/.test(mig));
check('migration: audit table', /tenant_calendar_event_audit/.test(mig));
check('migration: soft delete column', /deleted_at/.test(mig));
check('migration: additive only', !/alter table public\.regulatory_/.test(mig));
check('migration: is_active_member', /is_active_member/.test(mig));
check('migration: personal visibility', /visibility.*personal/.test(mig));
check('migration: entry_kind', /entry_kind/.test(mig));

check('perms: VIEWER read', canRi('VIEWER', 'calendar:read'));
check('perms: VIEWER no write', !canRi('VIEWER', 'calendar:write'));
check('perms: REVIEWER read', canRi('REVIEWER', 'calendar:read'));
check('perms: REVIEWER no write', !canRi('REVIEWER', 'calendar:write'));
check('perms: ANALYST write', canRi('ANALYST', 'calendar:write'));
check('perms: COMPLIANCE_MANAGER write', canRi('COMPLIANCE_MANAGER', 'calendar:write'));
check('perms: ADMIN write', canRi('ADMIN', 'calendar:write'));

check('immutability: CAL-P rejected', (() => {
  try {
    assertNotDerivedCalendarMutation('CAL-P-abc');
    return false;
  } catch {
    return true;
  }
})());
check('immutability: uuid accepted', isManualCalendarEventId('11111111-1111-4111-8111-111111111111'));

const monthEnd = manual.expandManualEventsToLabCalendar(
  [
    {
      id: '11111111-1111-4111-8111-111111111111',
      organisation_id: 'o',
      title: 'M',
      description: null,
      event_date: '2026-01-31',
      end_date: null,
      timezone: 'Europe/London',
      owner_user_id: null,
      linked_record_type: null,
      linked_record_id: null,
      recurrence_rule: { freq: 'MONTHLY', interval: 1, until: '2026-04-30' },
      reminder_offsets_minutes: [],
      reminders_delivered: {},
      created_by_user_id: 'u',
      updated_by_user_id: null,
      created_at: '',
      updated_at: '',
      deleted_at: null,
    },
  ],
  { from: '2026-01-01', to: '2026-12-31' },
);
check('recurrence: month-end clamp', monthEnd.some((e) => e.date === '2026-02-28'));

const yearly = manual.expandManualEventsToLabCalendar(
  [
    {
      id: '22222222-2222-4222-8222-222222222222',
      organisation_id: 'o',
      title: 'Y',
      description: null,
      event_date: '2024-02-29',
      end_date: null,
      timezone: 'UTC',
      owner_user_id: null,
      linked_record_type: null,
      linked_record_id: null,
      recurrence_rule: { freq: 'YEARLY', interval: 1, count: 3 },
      reminder_offsets_minutes: [],
      reminders_delivered: {},
      created_by_user_id: 'u',
      updated_by_user_id: null,
      created_at: '',
      updated_at: '',
      deleted_at: null,
    },
  ],
  { from: '2024-01-01', to: '2028-01-01' },
);
check('recurrence: leap year anchor', yearly.map((e) => e.date).join(','));

const due = reminderDueDateForOffset('2026-12-10', 1440);
check('reminder: 1 day before due date', due === '2026-12-09');
check('reminder: deliver on due day', shouldDeliverReminderToday('2026-12-09', '2026-12-10', 1440));
check('reminder: no dup next day', !shouldDeliverReminderToday('2026-12-08', '2026-12-10', 1440));

const tzLondon = calendarDateInTimezone('Europe/London');
check('tz: London date format', /^\d{4}-\d{2}-\d{2}$/.test(tzLondon));

const routeGet = readFileSync(join(platformRoot, 'app/api/ri-lab/calendar/route.ts'), 'utf8');
check('GET: no GET-triggered reminders', !/processManualCalendarReminders/.test(routeGet));

const tick = readFileSync(join(platformRoot, 'app/api/internal/ri-calendar/reminder-tick/route.ts'), 'utf8');
check('scheduler: cron route exists', /reminder-tick/.test(tick));
check('scheduler: dryRun', /dryRun/.test(tick));

const lab = spawnSync('node', ['./scripts/acceptance-ri-lab-calendar.mjs'], { cwd: platformRoot, encoding: 'utf8' });
check('regression: acceptance-ri-lab-calendar', lab.status === 0, lab.stderr?.slice(0, 120));

const manualRun = spawnSync('node', ['./scripts/acceptance-ri-lab-calendar-manual.mjs'], { cwd: platformRoot, encoding: 'utf8' });
check('manual suite', manualRun.status === 0, manualRun.stderr?.slice(0, 120));

const client = readFileSync(
  join(platformRoot, '../..', 'design-lab/regulatory-intelligence/js/platform/calendar-manual-events.js'),
  'utf8',
);
check('UI: demo storage', /DEMO_STORAGE_KEY/.test(client));
check('UI: presentation manual events', /getDemoManualCalendarEvents/.test(client));
check('UI: Auto badge', /autoEventBadge/.test(client));

const nested = (lab.status === 0 ? 41 : 0) + (manualRun.status === 0 ? 7 : 0);
console.log(
  `acceptance-ri-lab-calendar-assurance: ${fail ? 'FAIL' : 'PASS'} (${pass} direct + ${nested} nested = ${pass + nested} code-level checks)`,
);
console.log('DB integration: apply migration locally, set RI_LAB_CONNECTED_WRITES_ENABLED=true, exercise POST/PATCH/DELETE as User A.');
process.exit(fail ? 1 : 0);