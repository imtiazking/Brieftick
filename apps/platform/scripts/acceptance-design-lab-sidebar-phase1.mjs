#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'design-lab', 'regulatory-intelligence');
const icons = readFileSync(join(root, 'js', 'nav-icons.js'), 'utf8');
const css = readFileSync(join(root, 'css', 'ri.css'), 'utf8');
const app = readFileSync(join(root, 'js', 'app.js'), 'utf8');
const prefs = readFileSync(join(root, 'js', 'shell-nav-preferences.js'), 'utf8');
const nav = readFileSync(join(root, 'js', 'shell-navigation.js'), 'utf8');

let fail = 0;
const pass = (m) => console.log(`PASS: ${m}`);
const failMsg = (m) => {
  fail += 1;
  console.error(`FAIL: ${m}`);
};

if (/stroke-width="1\.75"/.test(icons) && icons.includes('layoutDashboard')) pass('outlined lucide-style icons');
else failMsg('nav-icons stroke / mapping');
if (/ri-sidebar__rail-toggle/.test(css) && /right:\s*-13px/.test(css)) pass('edge-mounted rail toggle css');
else failMsg('rail toggle positioning');
if (!/ri-sidebar__toolbar/.test(app) && app.includes('ri-sidebar__rail-toggle')) pass('sidebar markup uses rail toggle');
else failMsg('sidebar markup');
if (app.includes('ri-sidebar__scroll') && /\.ri-sidebar__scroll/.test(css)) pass('sidebar scroll shell isolates rail toggle');
else failMsg('sidebar scroll shell');
if (prefs.includes('navRailToggleChevrons') && prefs.includes('Collapse sidebar')) pass('toggle labels and chevrons');
else failMsg('toggle preferences');
if (nav.includes("icon: 'gitCompareArrows'") && nav.includes("icon: 'sparkles'")) pass('per-item icon mapping preserved');
else failMsg('navigation icon mapping');
if (!/body\s*\{/.test(css.slice(css.indexOf('.ri-sidebar__rail-toggle')))) pass('sidebar css block scoped');
else failMsg('unexpected global in sidebar section');

console.log(`acceptance-design-lab-sidebar-phase1: ${fail ? 'FAIL' : 'PASS'}`);
process.exit(fail ? 1 : 0);