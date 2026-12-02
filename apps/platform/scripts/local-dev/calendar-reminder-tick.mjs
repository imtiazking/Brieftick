#!/usr/bin/env node
import { loadLocalEnvFile } from '../../lib/ri/reasoner/load-local-env.mjs';

loadLocalEnvFile();
const secret = process.env.CRON_SECRET?.trim();
if (!secret) {
  console.error(JSON.stringify({ ok: false, error: 'CRON_SECRET missing' }));
  process.exit(1);
}
const port = process.env.FORGENIQ_REVIEW_PORT || process.env.FORGENIQ_DEV_PORT || 3001;
const res = await fetch(`http://127.0.0.1:${port}/api/internal/ri-calendar/reminder-tick?dryRun=1`, {
  headers: { Authorization: `Bearer ${secret}` },
});
const body = await res.json().catch(() => ({}));
console.log(JSON.stringify({ status: res.status, ...body }, null, 2));
process.exit(res.ok ? 0 : 1);