import 'server-only';

import Stripe from 'stripe';
import { stripeSecretKey } from '@/lib/commercial/config';

let client: Stripe | null | undefined;

export function getStripeClient(): Stripe | null {
  if (client !== undefined) return client;
  const key = stripeSecretKey();
  if (!key) {
    client = null;
    return client;
  }
  client = new Stripe(key, { typescript: true });
  return client;
}