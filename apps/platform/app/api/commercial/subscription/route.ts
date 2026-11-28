import { NextResponse } from 'next/server';
import { requireOrganisation } from '@/lib/auth/require-organisation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isCommercialPlatformEnabled } from '@/lib/commercial/config';
import { requireUser } from '@/lib/auth/session';
import { loadOrganisationProductEntitlements } from '@/lib/platform/product-entitlements';

export async function GET() {
  if (!isCommercialPlatformEnabled()) {
    return NextResponse.json({ ok: false, error: 'commercial_disabled' }, { status: 404 });
  }
  try {
    await requireUser();
    const { organisationId } = await requireOrganisation();
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false, error: 'supabase_unavailable' }, { status: 503 });

    const [{ data: commercial }, { data: subs }, entitled] = await Promise.all([
      supabase
        .from('organisation_commercial')
        .select('subscription_status, seat_limit, billing_suspended, onboarding_step, stripe_customer_id')
        .eq('organisation_id', organisationId)
        .maybeSingle(),
      supabase
        .from('organisation_subscriptions')
        .select('stripe_subscription_id, status, stripe_price_ids, current_period_end, trial_end, cancel_at_period_end')
        .eq('organisation_id', organisationId)
        .order('updated_at', { ascending: false })
        .limit(3),
      loadOrganisationProductEntitlements(supabase, organisationId),
    ]);

    return NextResponse.json({
      ok: true,
      organisationId,
      commercial,
      subscriptions: subs ?? [],
      entitled,
      testModeOnly: true,
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }
}