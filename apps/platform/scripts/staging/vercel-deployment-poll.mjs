#!/usr/bin/env node
/**
 * Bounded Vercel deployment status polling (no indefinite waits).
 */
import { spawnSync } from 'node:child_process';

const DEFAULT_TIMEOUT_MS = Number(process.env.FORGENIQ_DEPLOY_POLL_TIMEOUT_MS || 20 * 60 * 1000);
const DEFAULT_INTERVAL_MS = Number(process.env.FORGENIQ_DEPLOY_POLL_INTERVAL_MS || 15_000);
const DEFAULT_MAX_ATTEMPTS = Number(process.env.FORGENIQ_DEPLOY_POLL_MAX_ATTEMPTS || 0);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function parseDeploymentStatus(inspectText) {
  const text = `${inspectText || ''}`;
  if (/\b(?:●|status\s+)?Error\b/i.test(text) || /\bFAILED\b/i.test(text)) return 'ERROR';
  if (/\b(?:●|status\s+)?Ready\b/i.test(text) || /\bREADY\b/i.test(text)) return 'READY';
  if (/\bBUILDING\b/i.test(text) || /\bQueued\b/i.test(text)) return 'BUILDING';
  return 'UNKNOWN';
}

export function inspectDeploymentText(vercelBin, deploymentIdOrUrl, scope, cwd, env = {}) {
  const r = spawnSync(vercelBin, ['inspect', deploymentIdOrUrl, `--scope=${scope}`], {
    cwd,
    encoding: 'utf8',
    env,
    shell: process.platform === 'win32',
  });
  const text = `${r.stdout || ''}${r.stderr || ''}`;
  const id = text.match(/dpl_[A-Za-z0-9]+/)?.[0] ?? null;
  return { text, status: parseDeploymentStatus(text), exitCode: r.status, id };
}

function emitPollEvent(payload) {
  if (process.env.FORGENIQ_DEPLOY_EVENTS === '0') return;
  process.stdout.write(`FORGENIQ_DEPLOY_EVENT ${JSON.stringify({ phase: 'vercel_poll', ...payload })}\n`);
}

/** One-shot Vercel inspect (no waiting). */
export function inspectDeploymentReadyOnce(vercelBin, deploymentIdOrUrl, scope, cwd, env = process.env) {
  const last = inspectDeploymentText(vercelBin, deploymentIdOrUrl, scope, cwd, env);
  return {
    ok: last.status === 'READY',
    status: last.status,
    deploymentId: last.id,
    last,
  };
}

export async function pollDeploymentReady(vercelBin, deploymentIdOrUrl, options = {}) {
  const {
    scope,
    cwd = process.cwd(),
    env = process.env,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    intervalMs = DEFAULT_INTERVAL_MS,
    maxAttempts = DEFAULT_MAX_ATTEMPTS,
    label = deploymentIdOrUrl,
    onProgress = null,
  } = options;

  const deadline = Date.now() + timeoutMs;
  let attempt = 0;
  let last = null;

  emitPollEvent({ status: 'started', label, timeoutMs });

  while (Date.now() < deadline) {
    attempt += 1;
    if (maxAttempts > 0 && attempt > maxAttempts) {
      emitPollEvent({ status: 'failed', code: 'poll_max_attempts', attempt });
      return { ok: false, code: 'poll_max_attempts', attempt, last };
    }
    last = inspectDeploymentText(vercelBin, deploymentIdOrUrl, scope, cwd, env);
    if (typeof onProgress === 'function') onProgress({ attempt, last });
    emitPollEvent({ status: 'tick', attempt, deploymentStatus: last.status, deploymentId: last.id });

    if (last.status === 'READY') {
      emitPollEvent({ status: 'complete', attempt, deploymentId: last.id });
      return { ok: true, status: 'READY', attempt, deploymentId: last.id, last, polled: true };
    }
    if (last.status === 'ERROR') {
      emitPollEvent({ status: 'failed', code: 'deployment_error', attempt });
      return { ok: false, code: 'deployment_error', attempt, last };
    }
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) break;
    await sleep(Math.min(intervalMs, remainingMs));
  }

  emitPollEvent({ status: 'failed', code: 'poll_timeout', attempt, timeoutMs });
  return {
    ok: false,
    code: 'poll_timeout',
    attempt,
    timeoutMs,
    last,
    label,
  };
}