#!/usr/bin/env node
import { register } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import pg from 'pg';

const platformRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
process.env.STRIPE_TEST_PRICE_RC_MONTHLY = 'price_test_rc_monthly_fixture';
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
const { productsForStripePriceIds } = await import('../lib/commercial/stripe-catalogue.ts');

const { embedded, adminUrl } = await resetAndStartEmbedded({ port: 54366 });
const admin = new pg.Client({ connectionString: adminUrl });
await admin.connect();
try {
  await applyAllMigrations(admin);
  await ensureAppRole(admin);
  await applyReferenceSeed(admin);
  const products = productsForStripePriceIds(['price_test_rc_monthly_fixture']);
  if (!products.includes('risk_controls')) throw new Error('price_mapping');
  await admin.query(
    `insert into organisations (id, name, slug, product_entitlements, entitlement_source)
     values ($1, 'sync org', 'sync-org', '[]'::jsonb, 'stripe') on conflict (id) do update set entitlement_source = 'stripe'`,
    [ORG_A],
  );
  await admin.query(`update organisations set product_entitlements = $1::jsonb where id = $2`, [
    JSON.stringify(products),
    ORG_A,
  ]);
  const { rows } = await admin.query(`select product_entitlements from organisations where id = $1`, [ORG_A]);
  if (!rows[0]?.product_entitlements?.includes('risk_controls')) throw new Error('db_sync');
  console.log('PASS: stripe price → entitlement persistence');
} finally {
  await admin.end();
  await stopEmbedded(embedded);
}