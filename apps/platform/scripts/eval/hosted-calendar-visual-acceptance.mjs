#!/usr/bin/env node
/** Hosted candidate — calendar dropdown + modals (User A, genuine clicks). */
process.env.FORGENIQ_CAL_LOCAL_REVIEW = '0';
process.env.FORGENIQ_CAL_VISUAL_HOSTED = '1';
await import('./calendar-add-modal-visual-local.mjs');