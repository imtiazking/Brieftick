#!/usr/bin/env node
/** Local regression — dashboard + page calendar intelligence wiring (no browser). */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const lab = join(repo, 'design-lab/regulatory-intelligence/js');

function read(rel) {
  return readFileSync(join(lab, rel), 'utf8');
}

const checks = [
  ['calendar-intelligence-shared.js', /groupDayEvents/, 'grouping'],
  ['calendar-intelligence-shared.js', /CALENDAR_SELECTED_ISO_KEY/, 'shared selection key'],
  ['dashboard-concepts/concept1-calendar.js', /data-c1-cal-today/, 'today control'],
  ['dashboard-concepts/concept1-calendar.js', /bindCalendarAddMenu/, 'add menu'],
  ['dashboard-concepts/concept1-calendar.js', /renderGroupedDayDetail/, 'grouped detail'],
  ['regulatory-calendar-page.js', /reloadDemoCalendar/, 'demo manual sync'],
  ['regulatory-calendar-page.js', /bindCalendarAddMenu/, 'page add menu'],
  ['platform/calendar-manual-events.js', /entry_kind.*note/, 'note entries'],
];

let fail = 0;
for (const [file, re, label] of checks) {
  const ok = re.test(read(file));
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label} (${file})`);
  if (!ok) fail += 1;
}

process.exit(fail ? 1 : 0);