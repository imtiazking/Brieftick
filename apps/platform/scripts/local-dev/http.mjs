#!/usr/bin/env node
/** PERF-006 — bounded HTTP helper (never hangs the shell). */
export const DEFAULT_TIMEOUT_MS = 5_000;

/**
 * @param {string} url
 * @param {{ timeoutMs?: number, method?: string }} [opts]
 */
export async function httpGet(url, opts = {}) {
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = Date.now();
  try {
    const res = await fetch(url, {
      method: opts.method ?? 'GET',
      signal: controller.signal,
      redirect: 'follow',
      headers: { Accept: '*/*' },
    });
    const elapsedMs = Date.now() - started;
    return { ok: res.ok, status: res.status, elapsedMs, aborted: false };
  } catch (err) {
    const elapsedMs = Date.now() - started;
    const aborted = err?.name === 'AbortError';
    return {
      ok: false,
      status: 0,
      elapsedMs,
      aborted,
      error: aborted ? `timeout after ${timeoutMs}ms` : String(err?.message || err),
    };
  } finally {
    clearTimeout(timer);
  }
}