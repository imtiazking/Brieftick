import { NextResponse } from 'next/server';
import { requireOrganisation } from '@/lib/auth/require-organisation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isCommercialPlatformEnabled } from '@/lib/commercial/config';
import { getStripeClient } from '@/lib/commercial/stripe-client';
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
    await requireOrgAdmin();
    const { organisationId } = await requireOrganisation();
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false, error: 'supabase_unavailable' }, { status: 503 });

    const stripe = getStripeClient();
    if (!stripe) return NextResponse.json({ ok: false, error: 'stripe_not_configured' }, { status: 503 });

    const { data } = await supabase
      .from('organisation_commercial')
      .select('stripe_customer_id')
      .eq('organisation_id', organisationId)
      .maybeSingle();
    if (!data?.stripe_customer_id) {
      return NextResponse.json({ ok: false, error: 'no_billing_customer' }, { status: 400 });
    }

    const portal = await stripe.billingPortal.sessions.create({
      customer: data.stripe_customer_id,
      return_url: `${publicOrigin(request)}/account`,
    });

    return NextResponse.json({ ok: true, url: portal.url });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown_error';
    return NextResponse.json({ ok: false, error: message }, { status: message === 'organisation_admin_required' ? 403 : 401 });
  }
}