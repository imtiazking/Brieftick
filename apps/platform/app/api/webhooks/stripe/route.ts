import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import Stripe from 'stripe';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isCommercialPlatformEnabled, stripeWebhookSecret } from '@/lib/commercial/config';
import { processStripeWebhookEvent } from '@/lib/commercial/stripe-webhook-processor';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  if (!isCommercialPlatformEnabled()) {
    return NextResponse.json({ ok: false, error: 'commercial_disabled' }, { status: 404 });
  }
  const secret = stripeWebhookSecret();
  if (!secret) {
    return NextResponse.json({ ok: false, error: 'webhook_not_configured' }, { status: 503 });
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'admin_unavailable' }, { status: 503 });
  }

  const body = await request.text();
  const sig = (await headers()).get('stripe-signature');
  if (!sig) {
    return NextResponse.json({ ok: false, error: 'missing_signature' }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = Stripe.webhooks.constructEvent(body, sig, secret);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'invalid_signature';
    return NextResponse.json({ ok: false, error: 'invalid_signature', detail: message }, { status: 400 });
  }

  if (event.livemode) {
    return NextResponse.json({ ok: false, error: 'livemode_forbidden' }, { status: 403 });
  }

  const result = await processStripeWebhookEvent(admin, event);
  const status = result.status === 'failed' ? 500 : 200;
  return NextResponse.json({ ok: result.status !== 'failed', result }, { status });
}