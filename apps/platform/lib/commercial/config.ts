import 'server-only';

/** Commercial features gated on staging; never enables live Stripe keys automatically. */
export function isCommercialPlatformEnabled(): boolean {
  return process.env.FORGENIQ_COMMERCIAL_ENABLED === '1' || process.env.FORGENIQ_COMMERCIAL_ENABLED === 'true';
}

export function assertCommercialTestModeOnly(secretKey: string | undefined): void {
  const key = secretKey?.trim() ?? '';
  if (!key) return;
  if (key.startsWith('sk_live_')) {
    throw new Error('stripe_live_key_forbidden');
  }
}

export function stripeWebhookSecret(): string | null {
  return process.env.STRIPE_WEBHOOK_SECRET?.trim() || null;
}

export function stripeSecretKey(): string | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim() || null;
  if (key) assertCommercialTestModeOnly(key);
  return key;
}