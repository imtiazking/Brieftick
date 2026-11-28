#!/usr/bin/env node
import { register } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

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

process.env.STRIPE_TEST_PRICE_BUNDLE_MONTHLY = 'price_bundle_fixture';
const { COMMERCIAL_PLAN_CATALOGUE, productsForStripePriceIds } = await import('../lib/commercial/stripe-catalogue.ts');

const products = productsForStripePriceIds(['price_bundle_fixture']);
if (
  products.includes('market_intelligence') &&
  products.includes('regulatory_intelligence') &&
  products.includes('risk_controls')
) {
  console.log('PASS: bundle price maps to MI+RI+RC');
} else {
  throw new Error('catalogue_mapping');
}
if (COMMERCIAL_PLAN_CATALOGUE.length >= 8) {
  console.log('PASS: commercial plan catalogue present');
} else {
  throw new Error('catalogue_size');
}