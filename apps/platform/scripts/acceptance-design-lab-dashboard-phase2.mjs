#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const lab = join(repo, 'design-lab', 'regulatory-intelligence');
const bundle = join(repo, 'apps', 'platform', 'design-lab-bundle', 'regulatory-intelligence');

// Sidebar chrome (ri.css / shell-navigation / nav-icons) may change under authorised
 // WDG-016 nest work; keep preferences persistence contract protected.
const PROTECTED = [
  'design-lab/regulatory-intelligence/js/shell-nav-preferences.js',
];

let fail = 0;
const pass = (m) => console.log(`PASS: ${m}`);
const failMsg = (m) => {
  fail += 1;
  console.error(`FAIL: ${m}`);
};

const views = readFileSync(join(lab, 'js', 'views.js'), 'utf8');
if (views.includes("case 'dashboard-concepts'") && views.includes('renderDashboardConceptsExplorer')) {
  pass('dashboard-concepts exploration routes retained');
} else failMsg('views routing');
if (
  views.includes('function viewDashboard()') &&
  views.includes('renderOperationalConcept1Dashboard')
) {
  pass('operational viewDashboard uses approved Concept 1');
} else failMsg('viewDashboard Concept 1 integration');

const indexHtml = readFileSync(join(lab, 'index.html'), 'utf8');
if (indexHtml.includes('dashboard-concepts.css')) pass('isolated concept stylesheet linked');
else failMsg('stylesheet link');

for (const rel of PROTECTED) {
  const diff = execSync(`git diff -- ${rel}`, { cwd: repo, encoding: 'utf8' });
  if (diff.trim()) failMsg(`protected file modified: ${rel}`);
  else pass(`unchanged: ${rel}`);
}

const miRoot = join(repo, 'design-lab', 'market-intel');
const miDiff = execSync('git diff -- design-lab/market-intel apps/platform/design-lab-bundle/market-intel', {
  cwd: repo,
  encoding: 'utf8',
});
if (!miDiff.trim()) pass('Market Intelligence tree unchanged');
else failMsg('Market Intelligence modified');
if (existsSync(miRoot) || existsSync(join(repo, 'design-lab', 'market-intel'))) {
  /* optional presence — path may be market-intel */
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

const carouselFiles = [
  'js/dashboard-concepts/concept1-carousel.js',
  'js/dashboard-concepts/concept1-carousel-data.js',
];
for (const rel of carouselFiles) {
  if (existsSync(join(lab, rel)) && existsSync(join(bundle, rel))) pass(`concept1 carousel: ${rel}`);
  else failMsg(`concept1 carousel sync: ${rel}`);
}
const conceptsCss = readFileSync(join(lab, 'css', 'dashboard-concepts.css'), 'utf8');
if (conceptsCss.includes('ri-dash-c1-carousel__track') && conceptsCss.includes('--c1-glass-bg:')) {
  pass('concept1 carousel CSS present without removing glass tokens');
} else failMsg('concept1 carousel CSS / glass tokens');
const renderJs = readFileSync(join(lab, 'js', 'dashboard-concepts', 'concept1-render.js'), 'utf8');
if (renderJs.includes('renderConcept1Carousel') && renderJs.includes('Regulatory Intelligence')) {
  pass('concept1 row2 wired to carousels');
} else failMsg('concept1 row2 carousel wiring');
const carouselData = readFileSync(join(lab, 'js', 'dashboard-concepts', 'concept1-carousel-data.js'), 'utf8');
if (carouselData.includes('data-c1-title') && !carouselData.includes('data-c1-select')) {
  pass('concept1 minimalist carousel nav (title + chevrons)');
} else failMsg('concept1 minimalist carousel nav');
if (!carouselData.includes('getConnectedCatalogue()')) {
  pass('connected obligation trend passes store into getConnectedCatalogue');
} else failMsg('connected obligation trend must not call getConnectedCatalogue() without state (RI-OPS-001)');
const guardJs = join(lab, 'js', 'dashboard-concepts', 'concept1-widget-render-guard.js');
if (existsSync(guardJs)) pass('concept1 widget render guard (RI-OPS-001 resilience)');
else failMsg('concept1 widget render guard missing');
if (existsSync(join(lab, 'js', 'dashboard-concepts', 'concept1-notifications-bell.js'))) {
  pass('concept1 notification bell module present');
} else failMsg('concept1 notification bell module');
const bellCss = readFileSync(join(lab, 'css', 'dashboard-concepts.css'), 'utf8');
if (bellCss.includes('.ri-dash-c1-notify__bell') && bellCss.includes('#c1-chrome-notifications')) {
  pass('concept1 notification bell scoped CSS');
} else failMsg('concept1 notification bell CSS');
const renderJs2 = readFileSync(join(lab, 'js', 'dashboard-concepts', 'concept1-render.js'), 'utf8');
if (renderJs2.includes('concept1Row4') && existsSync(join(lab, 'js', 'dashboard-concepts', 'concept1-row4-data.js'))) {
  pass('concept1 row4 intelligence panels');
} else failMsg('concept1 row4');
if (bellCss.includes('ri-dash-c1__row--intel')) pass('concept1 row4 layout CSS');
else failMsg('concept1 row4 layout CSS');
if (existsSync(join(lab, 'js', 'dashboard-concepts', 'concept1-customize.js'))) pass('concept1 dashboard customise module');
else failMsg('concept1 customise module');
if (renderJs2.includes('concept1CustomizeShell') && bellCss.includes('ri-dash-c1__row--journey')) pass('concept1 eight KPI journey + workspace');
else failMsg('concept1 customisable workspace');

const gate = readFileSync(join(lab, 'js', 'platform', 'connectivity-gate.js'), 'utf8');
if (gate.includes('isDashboardConceptsPreviewRoute')) pass('dashboard-concepts allowed through connectivity gate');
else failMsg('connectivity gate');

const cal = readFileSync(join(lab, 'js', 'calendar-rail-policy.js'), 'utf8');
if (
  /dashboard-concepts/.test(cal) &&
  cal.includes("raw === 'dashboard'") &&
  cal.includes("return 'hidden'")
) {
  pass('operational dashboard and concepts hide external calendar rail');
} else failMsg('calendar rail policy');

const headerRoute = readFileSync(join(lab, 'js', 'dashboard-concepts', 'concept1-header-route.js'), 'utf8');
if (headerRoute.includes("path === '/dashboard'") && headerRoute.includes('dashboard-concepts/1')) {
  pass('Concept 1 chrome covers operational #/dashboard');
} else failMsg('Concept 1 operational route guard');

if (existsSync(join(lab, 'js', 'design-system', 'index.js'))) pass('design-system reuse scaffold present');
else failMsg('design-system scaffold');

console.log(`acceptance-design-lab-dashboard-phase2: ${fail ? 'FAIL' : 'PASS'}`);
process.exit(fail ? 1 : 0);