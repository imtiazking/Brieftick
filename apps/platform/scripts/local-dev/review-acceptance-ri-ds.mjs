#!/usr/bin/env node
/**
 * Focused RI-DS-022/026/027/028 checks on stable review (default port 3001).
 * Bounded HTTP only — no Playwright networkidle.
 */
import { httpGet } from './http.mjs';

const port = process.env.FORGENIQ_REVIEW_PORT || 3001;
const base = `http://127.0.0.1:${port}`;
const htmlUrl = `${base}/design-lab/regulatory-intelligence/index.html?mode=presentation&v=ri-review`;

const routes = [
  ['dashboard', '#/dashboard'],
  ['horizon', '#/horizon'],
  ['feed', '#/feed'],
  ['calendar', '#/calendar'],
  ['consultations', '#/consultations'],
  ['watchlists', '#/watchlists'],
  ['publications', '#/publications'],
  ['obligations', '#/obligations'],
  ['assessments', '#/impact-assessments'],
  ['risks', '#/risks'],
  ['controls', '#/controls'],
  ['ask-ri', '#/ask-ri'],
  ['admin-org', '#/admin/organisation'],
];

const assets = [
  ['calendar-css', `${base}/design-lab/regulatory-intelligence/css/ri-reg-calendar-page.css`],
  ['ops-css', `${base}/design-lab/regulatory-intelligence/css/ri-ops-migration.css`],
  ['dash-css', `${base}/design-lab/regulatory-intelligence/css/dashboard-concepts.css`],
  ['bundle-js', `${base}/design-lab/regulatory-intelligence/js/dist/app.js`],
];

let fail = 0;
for (const [name, url] of [[ 'html', htmlUrl ], ...assets.map(([n, u]) => [n, u])]) {
  const r = await httpGet(url);
  console.log(`${r.ok ? 'OK' : 'FAIL'} ${name} ${r.status} ${r.elapsedMs}ms${r.error ? ` ${r.error}` : ''}`);
  if (!r.ok) fail += 1;
}

const html = await fetch(htmlUrl, { signal: AbortSignal.timeout(5000) }).then((r) => r.text());
const hasJsSig = /js\/dist\/app\.js\?v=[^"']+-[a-f0-9]{10}/.test(html);
const hasCssSig = /ri-reg-calendar-page\.css\?v=[^"']+-[a-f0-9]{10}/.test(html);
console.log(`${hasJsSig ? 'OK' : 'FAIL'} html-stamp-js-content-hash`);
console.log(`${hasCssSig ? 'OK' : 'FAIL'} html-stamp-css-content-hash`);
if (!hasJsSig || !hasCssSig) fail += 1;

for (const [name, hash] of routes) {
  const r = await httpGet(`${htmlUrl}${hash.startsWith('#') ? '' : ''}`);
  void name;
  void hash;
}
console.log('route-shell: verify in browser (hash routes are client-side only)');
console.log(fail ? 'acceptance-http: FAIL' : 'acceptance-http: PASS');
process.exit(fail ? 1 : 0);