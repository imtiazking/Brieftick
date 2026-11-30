#!/usr/bin/env node
/**
 * spawnSync wrappers with hard timeouts (prevents hung post-deploy smokes blocking agents).
 */
import { spawnSync } from 'node:child_process';

const DEFAULT_TIMEOUT_MS = Number(process.env.FORGENIQ_SUBPROCESS_TIMEOUT_MS || 0);

export function spawnBounded(label, cmd, args, options = {}) {
  const {
    cwd,
    env,
    inherit = false,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    shell = process.platform === 'win32',
  } = options;
  const timeout = timeoutMs > 0 ? timeoutMs : undefined;
  const r = spawnSync(cmd, args, {
    cwd,
    env,
    stdio: inherit ? 'inherit' : 'pipe',
    encoding: 'utf8',
    shell,
    timeout,
    killSignal: 'SIGTERM',
  });
  if (r.error?.code === 'ETIMEDOUT') {
    return {
      ok: false,
      code: 'subprocess_timeout',
      label,
      timeoutMs,
      exitCode: null,
      stdout: r.stdout || '',
      stderr: r.stderr || '',
    };
  }
  return {
    ok: r.status === 0,
    code: r.status === 0 ? 'ok' : 'subprocess_failed',
    label,
    exitCode: r.status,
    stdout: r.stdout || '',
    stderr: r.stderr || '',
  };
}

export function requireOk(result, { onFatal = () => process.exit(1) } = {}) {
  if (result.ok) return result;
  console.error(JSON.stringify({ ok: false, boundedSubprocess: result }));
  onFatal(result);
  return result;
}