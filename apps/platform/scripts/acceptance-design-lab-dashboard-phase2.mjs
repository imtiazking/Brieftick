#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const lab = join(repo, 'design-lab', 'regulatory-intelligence');
const bundle = join(repo, 'apps', 'platform', 'design-lab-bundle', 'regulatory-intelligence');

const PROTECTED = [
  'design-lab/regulatory-intelligence/css/ri.css',
  'design-lab/regulatory-intelligence/js/app.js',
  'design-lab/regulatory-intelligence/js/shell-navigation.js',
  'design-lab/regulatory-intelligence/js/shell-nav-preferences.js',
  'design-lab/regulatory-intelligence/js/nav-icons.js',
];

let fail = 0;
const pass = (m) => console.log(`PASS: ${m}`);
const failMsg = (m) => {
  fail += 1;
  console.error(`FAIL: ${m}`);
};

const views = readFileSync(join(lab, 'js', 'views.js'), 'utf8');
if (views.includes("case 'dashboard-concepts'") && views.includes('renderDashboardConceptsExplorer')) {
  pass('dashboard-concepts route wired without replacing viewDashboard');
} else failMsg('views routing');
if (views.includes('function viewDashboard()')) pass('operational viewDashboard retained');
else failMsg('viewDashboard');

const indexHtml = readFileSync(join(lab, 'index.html'), 'utf8');
if (indexHtml.includes('dashboard-concepts.css')) pass('isolated concept stylesheet linked');
else failMsg('stylesheet link');

for (const rel of PROTECTED) {
  const diff = execSync(`git diff -- ${rel}`, { cwd: repo, encoding: 'utf8' });
  if (diff.trim()) failMsg(`protected file modified: ${rel}`);
  else pass(`unchanged: ${rel}`);
}

const nav = readFileSync(join(lab, 'js', 'shell-navigation.js'), 'utf8');
if (!nav.includes('dashboard-concepts')) pass('concepts not in sidebar nav');
else failMsg('sidebar nav pollution');

for (const n of [1, 2, 3, 4, 5]) {
  const p = join(lab, 'js', 'dashboard-concepts', n === 1 ? 'index.js' : 'layouts.js');
  if (existsSync(p)) continue;
}
if (existsSync(join(lab, 'js', 'dashboard-concepts', 'index.js'))) pass('concept module present');
else failMsg('concept module');
if (existsSync(join(bundle, 'js', 'dashboard-concepts', 'index.js'))) pass('bundle sync');
else failMsg('bundle sync');

const gate = readFileSync(join(lab, 'js', 'platform', 'connectivity-gate.js'), 'utf8');
if (gate.includes('isDashboardConceptsPreviewRoute')) pass('dashboard-concepts allowed through connectivity gate');
else failMsg('connectivity gate');

const cal = readFileSync(join(lab, 'js', 'calendar-rail-policy.js'), 'utf8');
if (/dashboard-concepts/.test(cal) && cal.includes("return 'hidden'")) pass('dashboard-concepts hide external calendar rail');
else failMsg('calendar rail policy');

console.log(`acceptance-design-lab-dashboard-phase2: ${fail ? 'FAIL' : 'PASS'}`);
process.exit(fail ? 1 : 0);