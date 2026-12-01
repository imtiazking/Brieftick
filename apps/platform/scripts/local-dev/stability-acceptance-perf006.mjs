#!/usr/bin/env node
/**
 * PERF-006 — bounded 15-minute stability sampling (no unbounded polling).
 */
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { httpGet } from './http.mjs';

const platformRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const base = (process.env.FORGENIQ_DEV_BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');

const DURATION_MS = Math.min(Number(process.env.PERF006_DURATION_MS || 15 * 60 * 1000), 15 * 60 * 1000);
const INTERVAL_MS = Math.max(Number(process.env.PERF006_INTERVAL_MS || 45_000), 10_000);
const deadline = Date.now() + DURATION_MS;

const urls = {
  health: `${base}/api/platform/health`,
  dashboard: `${base}/design-lab/regulatory-intelligence/index.html?mode=presentation&v=perf006#/dashboard`,
  calendar: `${base}/design-lab/regulatory-intelligence/index.html?mode=presentation&v=perf006#/calendar`,
  calendarCss: `${base}/design-lab/regulatory-intelligence/css/ri-reg-calendar-page.css?v=perf006`,
  bundle: `${base}/design-lab/regulatory-intelligence/js/dist/app.js?v=perf006`,
};

const evidenceDir = join(platformRoot, '..', '..', 'docs', 'uat', 'evidence', 'perf-006-stability');
mkdirSync(evidenceDir, { recursive: true });
const logPath = join(evidenceDir, `run-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`);

/** @type {{ sample: number, ts: string, probes: Record<string, unknown>, node?: { pid: number, wsMb: number, cpu: number } | null, conns?: number | null }[]} */
const samples = [];

function nodeStats(pid) {
  if (!pid || process.platform !== 'win32') return null;
  const ps = spawnSync(
    'powershell',
    [
      '-NoProfile',
      '-Command',
      `$p=Get-Process -Id ${pid} -ErrorAction SilentlyContinue; if($p){@{pid=$p.Id;wsMb=[math]::Round($p.WorkingSet64/1MB,1);cpu=$p.CPU}|ConvertTo-Json -Compress}`,
    ],
    { encoding: 'utf8' },
  );
  try {
    return JSON.parse((ps.stdout || '').trim());
  } catch {
    return null;
  }
}

function portConnCount() {
  if (process.platform !== 'win32') return null;
  const ps = spawnSync(
    'powershell',
    [
      '-NoProfile',
      '-Command',
      '(Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | Measure-Object).Count',
    ],
    { encoding: 'utf8' },
  );
  const n = Number((ps.stdout || '').trim());
  return Number.isFinite(n) ? n : null;
}

function listenerPid() {
  const ps = spawnSync(
    'powershell',
    [
      '-NoProfile',
      '-Command',
      'Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty OwningProcess',
    ],
    { encoding: 'utf8' },
  );
  const pid = Number((ps.stdout || '').trim());
  return Number.isFinite(pid) ? pid : null;
}

let sample = 0;
let failures = 0;

while (Date.now() < deadline) {
  sample += 1;
  const probes = {};
  for (const [name, url] of Object.entries(urls)) {
    const r = await httpGet(url);
    probes[name] = r;
    if (!r.ok) failures += 1;
  }
  const pid = listenerPid();
  const row = {
    sample,
    ts: new Date().toISOString(),
    probes,
    node: nodeStats(pid),
    conns: portConnCount(),
  };
  samples.push(row);
  appendFileSync(logPath, `${JSON.stringify(row)}\n`, 'utf8');
  const healthMs = probes.health?.elapsedMs ?? '—';
  console.log(
    `perf006 sample ${sample}: health=${probes.health?.ok ? 'ok' : 'FAIL'} ${healthMs}ms bundle=${probes.bundle?.ok ? 'ok' : 'FAIL'} conns=${row.conns ?? '—'} ramMb=${row.node?.wsMb ?? '—'}`,
  );

  const remaining = deadline - Date.now();
  if (remaining <= 0) break;
  await new Promise((r) => setTimeout(r, Math.min(INTERVAL_MS, remaining)));
}

const summary = {
  durationMs: DURATION_MS,
  intervalMs: INTERVAL_MS,
  samples: samples.length,
  failures,
  firstHealthMs: samples[0]?.probes?.health?.elapsedMs,
  lastHealthMs: samples[samples.length - 1]?.probes?.health?.elapsedMs,
  maxNodeWsMb: Math.max(...samples.map((s) => s.node?.wsMb ?? 0)),
  logPath,
};
writeFileSync(join(evidenceDir, 'last-summary.json'), JSON.stringify(summary, null, 2), 'utf8');
console.log('perf006 summary:', JSON.stringify(summary));

if (failures > 0) process.exit(1);
process.exit(0);