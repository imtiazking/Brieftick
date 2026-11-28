#!/usr/bin/env node
import { register } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import pg from 'pg';

const platformRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const hook = `
export async function resolve(specifier, context, next) {
  if (specifier === 'server-only') return { url: 'data:text/javascript,export {}', shortCircuit: true };
  if (specifier.startsWith('@/')) {
    const rel = specifier.slice(2);
    const root = ${JSON.stringify(pathToFileURL(platformRoot + '/').href)};
    return next(root + (/\\.(m?js|ts|json)$/.test(rel) ? rel : rel + '.ts'), context);
  }
  return next(specifier, context);
}`;
register(`data:text/javascript,${encodeURIComponent(hook)}`, import.meta.url);

const { ORG_A, applyAllMigrations, applyReferenceSeed, ensureAppRole, resetAndStartEmbedded, stopEmbedded } =
  await import('./local-db/harness.mjs');
const { createPgSupabaseClient } = await import('./local-db/pg-supabase-adapter.mjs');
const { syncOrganisationEntitlementsFromSubscription } = await import('../lib/commercial/entitlement-sync.ts');

const { embedded, adminUrl } = await resetAndStartEmbedded({ port: 54364 });
const admin = new pg.Client({ connectionString: adminUrl });
await admin.connect();
try {
  await applyAllMigrations(admin);
  await ensureAppRole(admin);
  await applyReferenceSeed(admin);
  await admin.query(
    `insert into public.organisations (id, name, slug, product_entitlements, entitlement_source)
     values ($1, 'Legacy staging org', 'legacy-staging', '["market_intelligence","regulatory_intelligence","risk_controls"]'::jsonb, 'legacy_default')
     on conflict (id) do update set product_entitlements = excluded.product_entitlements, entitlement_source = excluded.entitlement_source`,
    [ORG_A],
  );
  const sb = createPgSupabaseClient(adminUrl);
  const result = await syncOrganisationEntitlementsFromSubscription(sb, {
    organisationId: ORG_A,
    stripePriceIds: [],
    subscriptionStatus: 'canceled',
    billingSuspended: true,
  });
  if (result.updated) throw new Error('legacy_org_must_not_sync');
  const { rows } = await admin.query(`select product_entitlements from organisations where id = $1`, [ORG_A]);
  const products = rows[0]?.product_entitlements;
  if (!Array.isArray(products) || products.length < 3) throw new Error('legacy_entitlements_changed');
  console.log('PASS: legacy_default org entitlements preserved');
} finally {
  await admin.end();
  await stopEmbedded(embedded);
}