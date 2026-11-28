import type { ForgeniqProduct } from '@/lib/platform/product-entitlements';

/** Test-only plan identifiers — map to Stripe price IDs via env (no fixed commercial pricing). */
export type CommercialPlanKey =
  | 'mi_monthly'
  | 'mi_annual'
  | 'ri_monthly'
  | 'ri_annual'
  | 'rc_monthly'
  | 'rc_annual'
  | 'bundle_monthly'
  | 'bundle_annual'
  | 'trial_bundle';

export type CommercialPlanDef = {
  key: CommercialPlanKey;
  label: string;
  products: ForgeniqProduct[];
  interval: 'month' | 'year';
  trialDays?: number;
  seatBased: boolean;
  priceEnvVar: string;
};

export const COMMERCIAL_PLAN_CATALOGUE: CommercialPlanDef[] = [
  {
    key: 'mi_monthly',
    label: 'FORGENIQ Test — Market Intelligence (monthly)',
    products: ['market_intelligence'],
    interval: 'month',
    seatBased: true,
    priceEnvVar: 'STRIPE_TEST_PRICE_MI_MONTHLY',
  },
  {
    key: 'mi_annual',
    label: 'FORGENIQ Test — Market Intelligence (annual)',
    products: ['market_intelligence'],
    interval: 'year',
    seatBased: true,
    priceEnvVar: 'STRIPE_TEST_PRICE_MI_ANNUAL',
  },
  {
    key: 'ri_monthly',
    label: 'FORGENIQ Test — Regulatory Intelligence (monthly)',
    products: ['regulatory_intelligence'],
    interval: 'month',
    seatBased: true,
    priceEnvVar: 'STRIPE_TEST_PRICE_RI_MONTHLY',
  },
  {
    key: 'ri_annual',
    label: 'FORGENIQ Test — Regulatory Intelligence (annual)',
    products: ['regulatory_intelligence'],
    interval: 'year',
    seatBased: true,
    priceEnvVar: 'STRIPE_TEST_PRICE_RI_ANNUAL',
  },
  {
    key: 'rc_monthly',
    label: 'FORGENIQ Test — Risk & Controls (monthly)',
    products: ['risk_controls'],
    interval: 'month',
    seatBased: true,
    priceEnvVar: 'STRIPE_TEST_PRICE_RC_MONTHLY',
  },
  {
    key: 'rc_annual',
    label: 'FORGENIQ Test — Risk & Controls (annual)',
    products: ['risk_controls'],
    interval: 'year',
    seatBased: true,
    priceEnvVar: 'STRIPE_TEST_PRICE_RC_ANNUAL',
  },
  {
    key: 'bundle_monthly',
    label: 'FORGENIQ Test — MI + RI + R&C (monthly)',
    products: ['market_intelligence', 'regulatory_intelligence', 'risk_controls'],
    interval: 'month',
    seatBased: true,
    priceEnvVar: 'STRIPE_TEST_PRICE_BUNDLE_MONTHLY',
  },
  {
    key: 'bundle_annual',
    label: 'FORGENIQ Test — MI + RI + R&C (annual)',
    products: ['market_intelligence', 'regulatory_intelligence', 'risk_controls'],
    interval: 'year',
    seatBased: true,
    priceEnvVar: 'STRIPE_TEST_PRICE_BUNDLE_ANNUAL',
  },
  {
    key: 'trial_bundle',
    label: 'FORGENIQ Test — Full platform trial',
    products: ['market_intelligence', 'regulatory_intelligence', 'risk_controls'],
    interval: 'month',
    trialDays: 14,
    seatBased: true,
    priceEnvVar: 'STRIPE_TEST_PRICE_BUNDLE_MONTHLY',
  },
];

const planByKey = new Map(COMMERCIAL_PLAN_CATALOGUE.map((p) => [p.key, p]));

export function getPlan(planKey: string): CommercialPlanDef | null {
  return planByKey.get(planKey as CommercialPlanKey) ?? null;
}

export function resolvePriceId(plan: CommercialPlanDef): string | null {
  return process.env[plan.priceEnvVar]?.trim() || null;
}

/** Invert Stripe price id → products (merge multi-line-item subscriptions). */
export function productsForStripePriceIds(priceIds: string[]): ForgeniqProduct[] {
  const set = new Set<ForgeniqProduct>();
  for (const plan of COMMERCIAL_PLAN_CATALOGUE) {
    const priceId = resolvePriceId(plan);
    if (priceId && priceIds.includes(priceId)) {
      for (const p of plan.products) set.add(p);
    }
  }
  return [...set];
}

export function plansWithConfiguredPrices(): CommercialPlanDef[] {
  return COMMERCIAL_PLAN_CATALOGUE.filter((p) => Boolean(resolvePriceId(p)));
}