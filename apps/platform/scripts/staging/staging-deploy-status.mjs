#!/usr/bin/env node
/**
 * Single live status file for staging deploy / verify runs (agent-safe; no terminal tail loops).
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const repoRoot = resolve(process.cwd(), '..', '..');
export const LIVE_STATUS_PATH = join(repoRoot, 'docs', 'eval', '.staging-deploy-live-status.json');

export function emptyStatus({ mode = 'deploy', gitHead = null } = {}) {
  return {
    mode,
    gitHead,
    startedAt: new Date().toISOString(),
    vercel: { phase: 'pending', deploymentId: null, aliasUrl: null, status: null, completedAt: null, attempts: 0 },
    postDeployTests: { phase: 'pending', startedAt: null, completedAt: null, steps: [] },
    finishedAt: null,
    exitCode: null,
    ok: null,
  };
}

export function emitDeployEvent(payload) {
  process.stdout.write(`FORGENIQ_DEPLOY_EVENT ${JSON.stringify(payload)}\n`);
}

export function writeLiveStatus(partial) {
  mkdirSync(join(repoRoot, 'docs', 'eval'), { recursive: true });
  let base = emptyStatus();
  if (existsSync(LIVE_STATUS_PATH)) {
    try {
      base = { ...base, ...JSON.parse(readFileSync(LIVE_STATUS_PATH, 'utf8')) };
    } catch {
      /* reset */
    }
  }
  const next = { ...base, ...partial };
  writeFileSync(LIVE_STATUS_PATH, JSON.stringify(next, null, 2));
  return next;
}

export function patchVercel(patch) {
  const cur = existsSync(LIVE_STATUS_PATH) ? JSON.parse(readFileSync(LIVE_STATUS_PATH, 'utf8')) : emptyStatus();
  const vercel = { ...cur.vercel, ...patch };
  return writeLiveStatus({ vercel });
}

export function patchPostDeployTests(patch) {
  const cur = existsSync(LIVE_STATUS_PATH) ? JSON.parse(readFileSync(LIVE_STATUS_PATH, 'utf8')) : emptyStatus();
  const postDeployTests = { ...cur.postDeployTests, ...patch };
  return writeLiveStatus({ postDeployTests });
}

export function finishDeployStatus({ exitCode, ok, note = '' }) {
  const finishedAt = new Date().toISOString();
  const status = writeLiveStatus({ finishedAt, exitCode, ok, note });
  emitDeployEvent({ phase: 'run', status: ok ? 'finished' : 'failed', exitCode, finishedAt, note });
  process.stdout.write(`FORGENIQ_DEPLOY_FINISHED exit=${exitCode} ok=${ok ? 'true' : 'false'}\n`);
  return status;
}