#!/usr/bin/env node
/**
 * PERF-006 — port 3000 health diagnostics (hard 5s timeout per probe).
 */
import { httpGet } from './http.mjs';

const base = (process.env.FORGENIQ_DEV_BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');

const probes = [
  { name: 'platform-health', url: `${base}/api/platform/health` },
  { name: 'ri-html', url: `${base}/design-lab/regulatory-intelligence/index.html?mode=presentation` },
  {
    name: 'ri-calendar-css',
    url: `${base}/design-lab/regulatory-intelligence/css/ri-reg-calendar-page.css`,
  },
  {
    name: 'ri-bundled-entry',
    url: `${base}/design-lab/regulatory-intelligence/js/dist/app.js`,
  },
];

let fail = 0;
const rows = [];
for (const p of probes) {
  const r = await httpGet(p.url);
  const line = `${r.ok ? 'OK' : 'FAIL'} ${p.name} status=${r.status} ${r.elapsedMs}ms${r.error ? ` (${r.error})` : ''}`;
  console.log(line);
  rows.push({ ...p, ...r });
  if (!r.ok) fail += 1;
}

if (fail) process.exit(1);
process.exit(0);