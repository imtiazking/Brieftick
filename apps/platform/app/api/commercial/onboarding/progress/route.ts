import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/session';
import { requireOrganisation } from '@/lib/auth/require-organisation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isCommercialPlatformEnabled } from '@/lib/commercial/config';
import { updateOnboardingStep } from '@/lib/commercial/onboarding';

export async function GET() {
  if (!isCommercialPlatformEnabled()) {
    return NextResponse.json({ ok: false, error: 'commercial_disabled' }, { status: 404 });
  }
  try {
    await requireUser();
    const { organisationId } = await requireOrganisation();
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false, error: 'supabase_unavailable' }, { status: 503 });

    const { data, error } = await supabase
      .from('organisation_commercial')
      .select('onboarding_step, onboarding_data, subscription_status, seat_limit, stripe_customer_id')
      .eq('organisation_id', organisationId)
      .maybeSingle();
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 502 });

    return NextResponse.json({ ok: true, organisationId, commercial: data });
  } catch {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }
}

export async function PATCH(request: Request) {
  if (!isCommercialPlatformEnabled()) {
    return NextResponse.json({ ok: false, error: 'commercial_disabled' }, { status: 404 });
  }
  try {
    await requireUser();
    const { organisationId } = await requireOrganisation();
    const admin = createSupabaseAdminClient();
    if (!admin) return NextResponse.json({ ok: false, error: 'admin_unavailable' }, { status: 503 });

    const body = (await request.json()) as { step?: string; data?: Record<string, unknown> };
    if (!body.step) return NextResponse.json({ ok: false, error: 'step_required' }, { status: 400 });

    await updateOnboardingStep(admin, organisationId, body.step, body.data ?? {});
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown_error';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}