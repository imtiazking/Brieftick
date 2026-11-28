#!/usr/bin/env node
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

const { applyAllMigrations, ensureAppRole, resetAndStartEmbedded, stopEmbedded } = await import('./local-db/harness.mjs');

const { embedded, adminUrl } = await resetAndStartEmbedded({ port: 54365 });
const admin = new pg.Client({ connectionString: adminUrl });
await admin.connect();
try {
  await applyAllMigrations(admin);
  await ensureAppRole(admin);

  const evt = `evt_${randomUUID()}`;
  await admin.query(
    `insert into stripe_webhook_events (stripe_event_id, event_type, livemode, payload, processing_status)
     values ($1, 'customer.subscription.updated', false, '{"id":"x"}'::jsonb, 'processed')`,
    [evt],
  );
  let dupBlocked = false;
  try {
    await admin.query(
      `insert into stripe_webhook_events (stripe_event_id, event_type, livemode, payload, processing_status)
       values ($1, 'customer.subscription.updated', false, '{"id":"x"}'::jsonb, 'processed')`,
      [evt],
    );
  } catch (e) {
    dupBlocked = e.code === '23505';
  }
  if (!dupBlocked) throw new Error('webhook_idempotency_constraint');
  console.log('PASS: webhook event idempotency constraint');
} finally {
  await admin.end();
  await stopEmbedded(embedded);
}