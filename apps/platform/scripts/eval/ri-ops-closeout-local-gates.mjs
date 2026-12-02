#!/usr/bin/env node
/** Static closeout gates (no hosted cost). */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const customize = readFileSync(
  join(repo, 'design-lab/regulatory-intelligence/js/dashboard-concepts/concept1-customize.js'),
  'utf8',
);
const app = readFileSync(join(repo, 'design-lab/regulatory-intelligence/js/app.js'), 'utf8');

const checks = [
  [/ri-dash-c1-lib__widget-icon[^>]*title="\$\{esc\(w\.label\)\}"/s.test(customize), 'CUST-001 title on collapsed icon'],
  [
    /requestAnimationFrame\(\(\) => \{\s*mountOperationalSelects\(document\)/s.test(app),
    'DS-002 rAF mount after renderShell handlers',
  ],
];
let fail = 0;
for (const [ok, label] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}`);
  if (!ok) fail += 1;
}
process.exit(fail ? 1 : 0);