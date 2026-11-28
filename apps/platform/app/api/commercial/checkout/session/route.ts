import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/session';
import { requireOrganisation } from '@/lib/auth/require-organisation';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isCommercialPlatformEnabled } from '@/lib/commercial/config';
import { getPlan, resolvePriceId } from '@/lib/commercial/stripe-catalogue';
import { getStripeClient } from '@/lib/commercial/stripe-client';
import { updateOnboardingStep } from '@/lib/commercial/onboarding';
import { requireOrgAdmin } from '@/lib/commercial/access';

function publicOrigin(request: Request): string {
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || 'localhost:3000';
  const proto = request.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

export async function POST(request: Request) {
  if (!isCommercialPlatformEnabled()) {
    return NextResponse.json({ ok: false, error: 'commercial_disabled' }, { status: 404 });
  }
  try {
    const { userId } = await requireUser();
    const { organisationId } = await requireOrgAdmin();
    const admin = createSupabaseAdminClient();
    if (!admin) return NextResponse.json({ ok: false, error: 'admin_unavailable' }, { status: 503 });

    const stripe = getStripeClient();
    if (!stripe) return NextResponse.json({ ok: false, error: 'stripe_not_configured' }, { status: 503 });

    const body = (await request.json()) as { planKey?: string; quantity?: number };
    const plan = getPlan(body.planKey?.trim() ?? '');
    if (!plan) return NextResponse.json({ ok: false, error: 'invalid_plan' }, { status: 400 });
    const priceId = resolvePriceId(plan);
    if (!priceId) return NextResponse.json({ ok: false, error: 'price_not_configured' }, { status: 503 });

    const quantity = Math.max(1, Math.min(500, Number(body.quantity) || 1));
    const origin = publicOrigin(request);

    const { data: commercial } = await admin
      .from('organisation_commercial')
      .select('stripe_customer_id')
      .eq('organisation_id', organisationId)
      .maybeSingle();

    let customerId = commercial?.stripe_customer_id ?? null;
    if (!customerId) {
      const customer = await stripe.customers.create({
        metadata: { forgeniq_organisation_id: organisationId, forgeniq_clerk_user_id: userId },
      });
      customerId = customer.id;
      await admin.from('organisation_commercial').update({ stripe_customer_id: customerId }).eq('organisation_id', organisationId);
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: priceId, quantity }],
      success_url: `${origin}/onboarding/complete?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/onboarding?cancelled=1`,
      subscription_data: {
        metadata: { forgeniq_organisation_id: organisationId, plan_key: plan.key },
        trial_period_days: plan.trialDays,
      },
      metadata: { forgeniq_organisation_id: organisationId, plan_key: plan.key },
    });

    await updateOnboardingStep(admin, organisationId, 'checkout', { planKey: plan.key, checkoutSessionId: session.id });
    await admin
      .from('organisations')
      .update({ entitlement_source: 'stripe' })
      .eq('id', organisationId)
      .neq('entitlement_source', 'legacy_default');

    return NextResponse.json({ ok: true, url: session.url, sessionId: session.id, testModeOnly: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown_error';
    const status = message === 'organisation_admin_required' ? 403 : 400;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}