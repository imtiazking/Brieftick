#!/usr/bin/env node
/**
 * WDG-016 Findings & Triage nest + WDG-017 persistent filter chips.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const lab = join(repo, 'design-lab', 'regulatory-intelligence');
let fail = 0;
const pass = (m) => console.log(`PASS: ${m}`);
const failMsg = (m) => {
  fail += 1;
  console.error(`FAIL: ${m}`);
};

const nav = readFileSync(join(lab, 'js', 'shell-navigation.js'), 'utf8');
const icons = readFileSync(join(lab, 'js', 'nav-icons.js'), 'utf8');
const css = readFileSync(join(lab, 'css', 'ri.css'), 'utf8');
const triage = readFileSync(join(lab, 'js', 'platform', 'connected-triage.js'), 'utf8');
const app = readFileSync(join(lab, 'js', 'app.js'), 'utf8');

const queues = [
  'triage/all',
  'triage/ai-findings',
  'triage/verified-obligations',
  'triage/non-obligations',
  'triage/rejected',
  'triage/exceptions',
  'triage/not-applicable',
];
if (nav.includes("id: 'findings-triage'") && nav.includes('data-nav-nest-collapse') && queues.every((q) => nav.includes(q))) {
  pass('WDG-016 Findings & Triage nest with seven queue routes');
} else failMsg('WDG-016 nest structure');

if (nav.includes("path: 'triage/all'") && nav.includes('ri-sidebar__nest-parent')) {
  pass('WDG-016 parent label navigates to All Findings');
} else failMsg('WDG-016 parent href');

if (icons.includes('chevronDown') && icons.includes('layers') && icons.includes('fileX') && /stroke-width="1\.75"/.test(icons)) {
  pass('WDG-016 semantic icons at 1.75 stroke');
} else failMsg('WDG-016 icons');

if (
  css.includes('.ri-sidebar__nest-children') &&
  css.includes('.ri-sidebar__nestedlink') &&
  css.includes('html[data-ri-nav-mode="collapsed"] .ri-sidebar__scroll') &&
  css.includes('overflow: visible')
) {
  pass('WDG-016 nest + collapsed flyout overflow CSS');
} else failMsg('WDG-016 nest CSS');

if (
  triage.includes('ri-filter-chip') &&
  triage.includes('aria-pressed') &&
  triage.includes('is-selected') &&
  triage.includes('writeTriageFilterQuery') &&
  triage.includes('readTriageFilterQuery')
) {
  pass('WDG-017 filter chips track active dataset + hash sync');
} else failMsg('WDG-017 filter chips');

if (
  css.includes('.ri-filter-chip.is-selected') &&
  css.includes('rgba(212, 168, 90') &&
  css.includes('.ri-triage-filter-row')
) {
  pass('WDG-017 gold selected filter styling scoped to triage');
} else failMsg('WDG-017 filter CSS');

if (app.includes("hash.split('?')[0]")) pass('route parsing strips triage filter query');
else failMsg('getRoute query strip');

const miDiff = execSync('git diff --stat -- design-lab/market-intel', { cwd: repo, encoding: 'utf8' });
if (!miDiff.trim()) pass('Market Intelligence unmodified');
else failMsg('Market Intelligence changed');

const concept1 = readFileSync(join(lab, 'js', 'dashboard-concepts', 'concept1-masonry.js'), 'utf8');
if (concept1.includes('applyConcept1Masonry') || concept1.length > 100) pass('Concept 1 masonry module intact');
else failMsg('Concept 1 masonry');

if (!nav.includes('/dashboard-concepts/1')) pass('no concept preview routes added to sidebar');
else failMsg('concept preview pollution');

console.log(`acceptance-wdg016-017-triage-nav-filters: ${fail ? 'FAIL' : 'PASS'}`);
process.exit(fail ? 1 : 0);
