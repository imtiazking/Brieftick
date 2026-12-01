#!/usr/bin/env node
/** Stop only an unresponsive Node listener on the review port (default 3001). */
process.env.FORGENIQ_DEV_PORT = process.env.FORGENIQ_REVIEW_PORT || process.env.FORGENIQ_DEV_PORT || '3001';
await import('./cleanup-stale.mjs');