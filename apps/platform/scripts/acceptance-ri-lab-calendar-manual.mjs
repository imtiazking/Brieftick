#!/usr/bin/env node
/**
 * RI-CAL-006–010 deterministic acceptance (no network / DB).
 */
import { register } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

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

const manual = await import('../lib/ri/lab-api/lab-calendar-manual.ts');
const { buildLabCalendar } = await import('../lib/ri/lab-api/lab-calendar.ts');

let pass = 0;
let fail = 0;
const check = (id, ok, detail) => {
  if (ok) pass += 1;
  else {
    fail += 1;
    console.error(`FAIL: ${id}${detail ? ` — ${detail}` : ''}`);
  }
};

const row = {
  id: '11111111-1111-4111-8111-111111111111',
  organisation_id: 'org',
  title: 'Compliance committee prep',
  description: 'Manual',
  event_date: '2026-12-10',
  end_date: null,
  timezone: 'UTC',
  owner_user_id: 'user_a',
  linked_record_type: null,
  linked_record_id: null,
  recurrence_rule: { freq: 'WEEKLY', interval: 1, until: '2026-12-24' },
  reminder_offsets_minutes: [1440],
  reminders_delivered: {},
  created_by_user_id: 'user_a',
  updated_by_user_id: null,
  created_at: '',
  updated_at: '',
  deleted_at: null,
};

const weekly = manual.expandManualEventsToLabCalendar([row], { from: '2026-12-01', to: '2026-12-31' });
check('RI-CAL-009 weekly expansion', weekly.length === 3, weekly.map((e) => e.date).join(','));
check('RI-CAL-006 manual kind', weekly.every((e) => e.kind === 'manual' && e.eventSource === 'manual'));
check('RI-CAL-006 editable manual', weekly.every((e) => e.editable === true));

const derived = buildLabCalendar(
  {
    publications: [{ id: 'p1', title: 'Test', effective_date: '2026-12-05' }],
    obligations: [],
    impacts: [],
    actions: [],
  },
  { organisationId: 'org', scope: 'operational', from: '2026-12-01', window: 30 },
);
const merged = manual.mergeDerivedAndManualEvents(derived.events, weekly);
check('RI-CAL-006 merge preserves derived immutability', merged.some((e) => e.eventSource === 'derived' && e.editable === false));
check('RI-CAL-006 merge includes manual', merged.some((e) => e.eventSource === 'manual'));
check('RI-CAL-007 derived ids are CAL-P', derived.events.every((e) => e.id.startsWith('CAL-') && !e.id.startsWith('CAL-M-')));

check(
  'RI-CAL-OPER-EXCLUDE cal-life title',
  manual.isOperationalUatHarnessCalendarRow({ title: '[CAL-LIFE-1796309252711] dashboard_note create', description: '' }),
);
check(
  'RI-CAL-OPER-EXCLUDE cal-life desc',
  manual.isOperationalUatHarnessCalendarRow({ title: 'User note', description: 'Connected lifecycle dashboard_note' }),
);
check(
  'RI-CAL-OPER-EXCLUDE genuine duplicate title',
  !manual.isOperationalUatHarnessCalendarRow({ title: 'test2', description: 'User note' }),
);

const monthly2025 = manual.expandManualEventsToLabCalendar(
  [
    {
      ...row,
      id: '33333333-3333-4333-8333-333333333333',
      event_date: '2025-01-31',
      recurrence_rule: { freq: 'MONTHLY', interval: 1, until: '2025-03-31' },
    },
  ],
  { from: '2025-01-01', to: '2025-12-31' },
);
check('RI-CAL-009 month-end Jan→Feb', monthly2025.some((e) => e.date === '2025-02-28'));

console.log(`acceptance-ri-lab-calendar-manual: ${fail ? 'FAIL' : 'PASS'} (${pass} checks)`);
process.exit(fail ? 1 : 0);