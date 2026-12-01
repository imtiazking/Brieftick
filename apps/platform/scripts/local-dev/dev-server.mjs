#!/usr/bin/env node
/**
 * PERF-006 — single local Next.js dev lifecycle (sync bundle, lock, bounded health).
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, writeFileSync, unlinkSync, readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { httpGet } from './http.mjs';

const platformRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const port = Number(process.env.FORGENIQ_DEV_PORT || 3000);
const base = `http://127.0.0.1:${port}`;
const lockPath = join(platformRoot, '.forgeniq-dev-server.lock');
const bundleApp = join(platformRoot, 'design-lab-bundle', 'regulatory-intelligence', 'js', 'dist', 'app.js');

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

function ensureBundle() {
  if (existsSync(bundleApp) && process.env.FORGENIQ_DEV_SKIP_SYNC === '1') {
    console.log('dev-server: bundle present; FORGENIQ_DEV_SKIP_SYNC=1');
    return;
  }
  const sync = join(dirname(fileURLToPath(import.meta.url)), '..', 'sync-design-lab-bundle.mjs');
  console.log('dev-server: syncing Design Lab bundle (includes PERF-001 js/dist)…');
  const r = spawnSync(process.execPath, [sync], { cwd: platformRoot, stdio: 'inherit' });
  if (r.status !== 0) {
    console.error('dev-server: sync-design-lab-bundle failed');
    process.exit(r.status || 1);
  }
}

async function assertPortAvailable() {
  const health = await httpGet(`${base}/api/platform/health`);
  if (health.ok) {
    const lockPid = readLockPid();
    console.log(
      `dev-server: already running on port ${port} (health ${health.elapsedMs}ms, lock pid=${lockPid ?? 'unknown'})`,
    );
    console.log('dev-server: reuse existing server or run: node scripts/local-dev/cleanup-stale.mjs');
    process.exit(0);
  }
  if (health.aborted || health.status === 0) {
    const cleanup = join(dirname(fileURLToPath(import.meta.url)), 'cleanup-stale.mjs');
    spawnSync(process.execPath, [cleanup], { cwd: platformRoot, stdio: 'inherit' });
  }
}

ensureBundle();
await assertPortAvailable();

const nextBin = join(platformRoot, 'node_modules', 'next', 'dist', 'bin', 'next');
const child = spawn(process.execPath, [nextBin, 'dev', '--port', String(port)], {
  cwd: platformRoot,
  stdio: 'inherit',
  env: { ...process.env, FORGENIQ_DEV_MANAGED: '1' },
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