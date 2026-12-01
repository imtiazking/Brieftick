#!/usr/bin/env node
/** PERF-006 — bounded health probes against the review server (default port 3001). */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const port = process.env.FORGENIQ_REVIEW_PORT || 3001;
const env = {
  ...process.env,
  FORGENIQ_DEV_BASE_URL: process.env.FORGENIQ_DEV_BASE_URL || `http://127.0.0.1:${port}`,
};
const r = spawnSync(process.execPath, [join(here, 'health-check.mjs')], { stdio: 'inherit', env });
process.exit(r.status ?? 1);