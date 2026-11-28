import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { requirePlatformOperator } from '@/lib/auth/platform-operator';
import { isCommercialPlatformEnabled } from '@/lib/commercial/config';

/** Read-only commercial health snapshot for platform operators. */
export async function GET() {
  if (!isCommercialPlatformEnabled()) {
    return NextResponse.json({ ok: false, error: 'commercial_disabled' }, { status: 404 });
  }
  try {
    await requirePlatformOperator();
    const admin = createSupabaseAdminClient();
    if (!admin) return NextResponse.json({ ok: false, error: 'admin_unavailable' }, { status: 503 });

    const [{ count: failedWebhooks }, { count: pendingWebhooks }, { data: stuckOnboarding }] = await Promise.all([
      admin.from('stripe_webhook_events').select('*', { count: 'exact', head: true }).eq('processing_status', 'failed'),
      admin.from('stripe_webhook_events').select('*', { count: 'exact', head: true }).eq('processing_status', 'pending'),
      admin
        .from('organisation_commercial')
        .select('organisation_id, onboarding_step, subscription_status')
        .neq('onboarding_step', 'complete')
        .limit(25),
    ]);

    return NextResponse.json({
      ok: true,
      webhookFailures: failedWebhooks ?? 0,
      webhookPending: pendingWebhooks ?? 0,
      incompleteOnboarding: stuckOnboarding ?? [],
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'forbidden' }, { status: 403 });
  }
}