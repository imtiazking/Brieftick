#!/usr/bin/env node
/**
 * PERF-006 — production-style local review (port 3001).
 * Full Next.js runtime: APIs, Clerk, presentation mode, Design Lab bundle — not a static mock.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { httpGet } from './http.mjs';

const platformRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const port = Number(process.env.FORGENIQ_REVIEW_PORT || 3001);
const base = `http://127.0.0.1:${port}`;
const lockPath = join(platformRoot, '.forgeniq-review-server.lock');
const devPort = Number(process.env.FORGENIQ_DEV_PORT || 3000);
const force = process.env.FORGENIQ_REVIEW_FORCE === '1';
const stopDev = process.env.FORGENIQ_REVIEW_STOP_DEV !== '0';

function readLockPid() {
  if (!existsSync(lockPath)) return null;
  try {
    const raw = JSON.parse(readFileSync(lockPath, 'utf8'));
    return typeof raw.pid === 'number' ? raw.pid : null;
  } catch {
    return null;
  }
}

function writeLock(pid) {
  writeFileSync(
    lockPath,
    JSON.stringify({ pid, port, startedAt: new Date().toISOString(), cwd: platformRoot }, null, 2),
    'utf8',
  );
}

function runCleanup(targetPort) {
  const cleanup = join(dirname(fileURLToPath(import.meta.url)), 'cleanup-stale.mjs');
  spawnSync(process.execPath, [cleanup], {
    cwd: platformRoot,
    stdio: 'inherit',
    env: { ...process.env, FORGENIQ_DEV_PORT: String(targetPort) },
  });
}

function portListenerPids(targetPort) {
  if (process.platform !== 'win32') {
    const out = spawnSync('lsof', ['-ti', `tcp:${targetPort}`], { encoding: 'utf8' });
    return [...new Set((out.stdout || '').split(/\s+/).filter(Boolean).map((p) => Number(p)))];
  }
  const ps = spawnSync(
    'powershell',
    [
      '-NoProfile',
      '-Command',
      `Get-NetTCPConnection -LocalPort ${targetPort} -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $_.OwningProcess } | Select-Object -Unique`,
    ],
    { encoding: 'utf8' },
  );
  return [...new Set((ps.stdout || '').split(/\s+/).map((s) => Number(s.trim())).filter((n) => Number.isFinite(n) && n > 0))];
}

async function stopResponsiveReviewServer() {
  const lockPid = readLockPid();
  if (lockPid) {
    console.log(`stable-review: stopping prior review pid ${lockPid} (lock file)…`);
    try {
      process.kill(lockPid);
    } catch (e) {
      console.warn(`stable-review: could not stop lock pid ${lockPid}:`, e?.message || e);
    }
  }
  for (const pid of portListenerPids(port)) {
    console.log(`stable-review: stopping listener pid ${pid} on port ${port}…`);
    try {
      process.kill(pid);
    } catch (e) {
      console.warn(`stable-review: could not stop pid ${pid}:`, e?.message || e);
    }
  }
  if (existsSync(lockPath)) unlinkSync(lockPath);
  for (let i = 0; i < 16; i += 1) {
    const h = await httpGet(`${base}/api/platform/health`);
    if (!h.ok) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  console.warn('stable-review: port still responsive after stop attempts; build may hit EADDRINUSE');
}

async function waitForHealth(maxAttempts = 24) {
  for (let i = 0; i < maxAttempts; i += 1) {
    const r = await httpGet(`${base}/api/platform/health`);
    if (r.ok) return r;
    await new Promise((resolve) => setTimeout(resolve, 2500));
  }
  return { ok: false, status: 0, elapsedMs: 0, error: 'review server did not become healthy in time' };
}

const existing = await httpGet(`${base}/api/platform/health`);
if (existing.ok && !force) {
  console.log(`stable-review: already listening on ${port} (health ${existing.elapsedMs}ms, lock pid=${readLockPid() ?? '—'})`);
  console.log(`stable-review: reuse for acceptance; set FORGENIQ_REVIEW_FORCE=1 to rebuild`);
  process.exit(0);
}

if (stopDev) {
  const devHealth = await httpGet(`http://127.0.0.1:${devPort}/api/platform/health`);
  if (devHealth.ok || devHealth.aborted || devHealth.status === 0) {
    console.log(`stable-review: releasing dev port ${devPort} before build (FORGENIQ_REVIEW_STOP_DEV=0 to skip)…`);
    runCleanup(devPort);
  }
}

if (force && existing.ok) {
  console.log('stable-review: FORGENIQ_REVIEW_FORCE — stopping current review listener…');
  await stopResponsiveReviewServer();
}

runCleanup(port);

const sync = join(dirname(fileURLToPath(import.meta.url)), '..', 'sync-design-lab-bundle.mjs');
console.log('stable-review: sync Design Lab bundle…');
if (spawnSync(process.execPath, [sync], { cwd: platformRoot, stdio: 'inherit' }).status !== 0) {
  process.exit(1);
}

console.log('stable-review: next build (one-off production compile)…');
if (spawnSync('npm', ['run', 'build'], { cwd: platformRoot, stdio: 'inherit', shell: true }).status !== 0) {
  process.exit(1);
}

const nextBin = join(platformRoot, 'node_modules', 'next', 'dist', 'bin', 'next');
const child = spawn(process.execPath, [nextBin, 'start', '--port', String(port)], {
  cwd: platformRoot,
  stdio: 'inherit',
  env: { ...process.env, NODE_ENV: 'production', FORGENIQ_REVIEW_MANAGED: '1' },
});

writeLock(child.pid);

function shutdown(signal) {
  try {
    child.kill(signal);
  } catch {
    /* ignore */
  }
  if (existsSync(lockPath)) unlinkSync(lockPath);
}

process.on('SIGINT', () => {
  shutdown('SIGINT');
  process.exit(0);
});
process.on('SIGTERM', () => {
  shutdown('SIGTERM');
  process.exit(0);
});

child.on('exit', (code) => {
  if (existsSync(lockPath)) unlinkSync(lockPath);
  process.exit(code ?? 0);
});

const ready = await waitForHealth();
if (!ready.ok) {
  console.error('stable-review: failed to confirm health:', ready.error || ready.status);
  shutdown('SIGTERM');
  process.exit(1);
}

console.log(`stable-review: ready on ${base} (health ${ready.elapsedMs}ms)`);
console.log(`stable-review: presentation RI — ${base}/design-lab/regulatory-intelligence/index.html?mode=presentation#/dashboard`);