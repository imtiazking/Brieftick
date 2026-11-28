#!/usr/bin/env node
/**
 * Idempotent Stripe TEST catalogue for FORGENIQ commercial staging.
 * Requires STRIPE_SECRET_KEY (sk_test_*). Never creates live prices.
 */
import Stripe from 'stripe';

const PLANS = [
  { env: 'STRIPE_TEST_PRICE_MI_MONTHLY', name: 'FORGENIQ Test — Market Intelligence', interval: 'month', meta: { forgeniq_product: 'market_intelligence' } },
  { env: 'STRIPE_TEST_PRICE_MI_ANNUAL', name: 'FORGENIQ Test — Market Intelligence', interval: 'year', meta: { forgeniq_product: 'market_intelligence' } },
  { env: 'STRIPE_TEST_PRICE_RI_MONTHLY', name: 'FORGENIQ Test — Regulatory Intelligence', interval: 'month', meta: { forgeniq_product: 'regulatory_intelligence' } },
  { env: 'STRIPE_TEST_PRICE_RI_ANNUAL', name: 'FORGENIQ Test — Regulatory Intelligence', interval: 'year', meta: { forgeniq_product: 'regulatory_intelligence' } },
  { env: 'STRIPE_TEST_PRICE_RC_MONTHLY', name: 'FORGENIQ Test — Risk & Controls', interval: 'month', meta: { forgeniq_product: 'risk_controls' } },
  { env: 'STRIPE_TEST_PRICE_RC_ANNUAL', name: 'FORGENIQ Test — Risk & Controls', interval: 'year', meta: { forgeniq_product: 'risk_controls' } },
  { env: 'STRIPE_TEST_PRICE_BUNDLE_MONTHLY', name: 'FORGENIQ Test — MI+RI+R&C Bundle', interval: 'month', meta: { forgeniq_product: 'bundle' } },
  { env: 'STRIPE_TEST_PRICE_BUNDLE_ANNUAL', name: 'FORGENIQ Test — MI+RI+R&C Bundle', interval: 'year', meta: { forgeniq_product: 'bundle' } },
];

const key = process.env.STRIPE_SECRET_KEY?.trim();
if (!key) {
  console.error(JSON.stringify({ ok: false, code: 'STRIPE_SECRET_KEY_missing' }));
  process.exit(2);
}
if (key.startsWith('sk_live_')) {
  console.error(JSON.stringify({ ok: false, code: 'live_key_forbidden' }));
  process.exit(2);
}

const stripe = new Stripe(key);

async function findProduct(name) {
  const list = await stripe.products.list({ limit: 100, active: true });
  return list.data.find((p) => p.name === name && p.metadata?.forgeniq_test === '1');
}

async function ensurePrice(productId, interval, envName) {
  const existing = process.env[envName]?.trim();
  if (existing?.startsWith('price_')) {
    try {
      const p = await stripe.prices.retrieve(existing);
      if (p.active) return { priceId: existing, reused: true };
    } catch {
      /* create below */
    }
  }
  const prices = await stripe.prices.list({ product: productId, active: true, limit: 20 });
  const match = prices.data.find((p) => p.recurring?.interval === interval && p.metadata?.forgeniq_env === envName);
  if (match) return { priceId: match.id, reused: true };
  const unitAmount = interval === 'year' ? 12000 : 1000;
  const created = await stripe.prices.create({
    product: productId,
    currency: 'gbp',
    unit_amount: unitAmount,
    recurring: { interval },
    nickname: `TEST ${envName}`,
    metadata: { forgeniq_env: envName, forgeniq_test: '1' },
  });
  return { priceId: created.id, reused: false };
}

const out = {};
for (const plan of PLANS) {
  let product = await findProduct(plan.name);
  if (!product) {
    product = await stripe.products.create({
      name: plan.name,
      metadata: { ...plan.meta, forgeniq_test: '1' },
    });
  }
  const { priceId, reused } = await ensurePrice(product.id, plan.interval, plan.env);
  out[plan.env] = { priceId, productId: product.id, reused };
  console.log(`${reused ? 'reuse' : 'create'} ${plan.env} → ${priceId}`);
}

const webhookUrl = process.env.FORGENIQ_STRIPE_WEBHOOK_URL?.trim() || 'https://staging-app.forgeniq.com/api/webhooks/stripe';
const events = [
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.payment_failed',
];
const endpoints = await stripe.webhookEndpoints.list({ limit: 20 });
let endpoint = endpoints.data.find((e) => e.url === webhookUrl);
if (!endpoint) {
  endpoint = await stripe.webhookEndpoints.create({ url: webhookUrl, enabled_events: events, description: 'FORGENIQ staging commercial' });
  console.log(`webhook created ${endpoint.id} (store whsec in STRIPE_WEBHOOK_SECRET on Vercel — not logged)`);
} else {
  await stripe.webhookEndpoints.update(endpoint.id, { enabled_events: events });
  console.log(`webhook updated ${endpoint.id}`);
}

import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const reportPath = join(dirname(fileURLToPath(import.meta.url)), '../../../docs/uat/evidence/stripe-test-catalogue-env-map.json');
writeFileSync(
  reportPath,
  JSON.stringify({ capturedAt: new Date().toISOString(), testModeOnly: true, prices: out, webhookEndpointId: endpoint.id, webhookUrl }, null, 2),
);

console.log(JSON.stringify({ ok: true, testModeOnly: true, priceCount: Object.keys(out).length }));