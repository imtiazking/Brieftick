import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import type { ForgeniqProduct } from '@/lib/platform/product-entitlements';
import { productsForStripePriceIds } from '@/lib/commercial/stripe-catalogue';

export type EntitlementSyncInput = {
  organisationId: string;
  stripePriceIds: string[];
  subscriptionStatus: string;
  billingSuspended: boolean;
  trialProducts?: ForgeniqProduct[];
};

function statusAllowsAccess(subscriptionStatus: string, billingSuspended: boolean): boolean {
  if (billingSuspended) return false;
  return ['active', 'trialing'].includes(subscriptionStatus);
}

/** Apply subscription-derived entitlements; never downgrades legacy_default orgs. */
export async function syncOrganisationEntitlementsFromSubscription(
  admin: SupabaseClient,
  input: EntitlementSyncInput,
): Promise<{ updated: boolean; products: ForgeniqProduct[] }> {
  const { data: org, error: orgErr } = await admin
    .from('organisations')
    .select('id, entitlement_source, product_entitlements')
    .eq('id', input.organisationId)
    .maybeSingle();
  if (orgErr) throw new Error(orgErr.message);
  if (!org) throw new Error('organisation_not_found');

  if (org.entitlement_source === 'legacy_default') {
    return { updated: false, products: (org.product_entitlements as ForgeniqProduct[]) ?? [] };
  }

  let products = productsForStripePriceIds(input.stripePriceIds);
  if (products.length === 0 && input.trialProducts?.length) {
    products = [...new Set(input.trialProducts)];
  }

  if (!statusAllowsAccess(input.subscriptionStatus, input.billingSuspended)) {
    products = [];
  }

  const { error: updErr } = await admin
    .from('organisations')
    .update({
      product_entitlements: products,
      entitlement_source: products.length ? 'stripe' : 'stripe',
    })
    .eq('id', input.organisationId);
  if (updErr) throw new Error(updErr.message);

  return { updated: true, products };
}

export async function applyActiveEntitlementOverride(
  admin: SupabaseClient,
  organisationId: string,
): Promise<ForgeniqProduct[] | null> {
  const now = new Date().toISOString();
  const { data, error } = await admin
    .from('commercial_entitlement_overrides')
    .select('products, expires_at')
    .eq('organisation_id', organisationId)
    .is('revoked_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  if (data.expires_at && data.expires_at < now) return null;
  const raw = data.products;
  if (!Array.isArray(raw)) return null;
  return raw.filter((p): p is ForgeniqProduct => typeof p === 'string');
}