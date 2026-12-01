#!/usr/bin/env node
/**
 * PERF-006 — stop only confirmed-unresponsive Node listeners on the dev port.
 * Does not kill arbitrary project processes or browser sessions.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { httpGet } from './http.mjs';

const platformRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const port = Number(process.env.FORGENIQ_DEV_PORT || 3000);
const base = `http://127.0.0.1:${port}`;
const lockPath = join(platformRoot, '.forgeniq-dev-server.lock');

function portListenerPids() {
  if (process.platform !== 'win32') {
    const out = spawnSync('lsof', ['-ti', `tcp:${port}`], { encoding: 'utf8' });
    return (out.stdout || '').split(/\s+/).filter(Boolean).map((p) => Number(p));
  }
  const ps = spawnSync(
    'powershell',
    [
      '-NoProfile',
      '-Command',
      `Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $_.OwningProcess } | Select-Object -Unique`,
    ],
    { encoding: 'utf8' },
  );
  return (ps.stdout || '')
    .split(/\s+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);
}

const alive = await httpGet(`${base}/api/platform/health`);
if (alive.ok) {
  console.log(`cleanup-stale: port ${port} responsive (${alive.elapsedMs}ms); no action`);
  process.exit(0);
}

console.log(`cleanup-stale: port ${port} not responsive; checking listeners…`);
const pids = [...new Set(portListenerPids())];
if (!pids.length) {
  console.log('cleanup-stale: no listener on port');
  if (existsSync(lockPath)) unlinkSync(lockPath);
  process.exit(0);
}

for (const pid of pids) {
  let name = 'unknown';
  if (process.platform === 'win32') {
    const gp = spawnSync('powershell', ['-NoProfile', '-Command', `(Get-Process -Id ${pid} -ErrorAction SilentlyContinue).ProcessName`], {
      encoding: 'utf8',
    });
    name = (gp.stdout || '').trim() || name;
  }
  if (name !== 'node') {
    console.log(`cleanup-stale: skip pid ${pid} (${name}) — not Node`);
    continue;
  }
  console.log(`cleanup-stale: stopping unresponsive node pid ${pid}`);
  try {
    process.kill(pid);
  } catch (e) {
    console.warn(`cleanup-stale: could not kill ${pid}:`, e?.message || e);
  }
}

if (existsSync(lockPath)) unlinkSync(lockPath);
process.exit(0);