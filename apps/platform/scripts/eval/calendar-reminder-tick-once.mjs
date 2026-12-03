#!/usr/bin/env node
/** POST authorised calendar reminder tick (requires CRON_SECRET in env). */
const base = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const cron = process.env.CRON_SECRET?.trim();
if (!cron) {
  console.error(JSON.stringify({ ok: false, error: 'CRON_SECRET missing' }));
  process.exit(2);
}
const res = await fetch(`${base}/api/internal/ri-calendar/reminder-tick`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${cron}` },
});
const body = await res.json().catch(() => ({}));
console.log(JSON.stringify({ status: res.status, body }));
process.exit(res.ok && body?.ok !== false ? 0 : 1);