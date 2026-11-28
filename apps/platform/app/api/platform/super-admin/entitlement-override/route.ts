import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { requirePlatformOperator } from '@/lib/auth/platform-operator';
import { isCommercialPlatformEnabled } from '@/lib/commercial/config';
import { logCommercialAudit } from '@/lib/commercial/audit';
import type { ForgeniqProduct } from '@/lib/platform/product-entitlements';
import { FORGENIQ_PRODUCTS } from '@/lib/platform/product-entitlements';

export async function POST(request: Request) {
  if (!isCommercialPlatformEnabled()) {
    return NextResponse.json({ ok: false, error: 'commercial_disabled' }, { status: 404 });
  }
  try {
    const { userId } = await requirePlatformOperator();
    const admin = createSupabaseAdminClient();
    if (!admin) return NextResponse.json({ ok: false, error: 'admin_unavailable' }, { status: 503 });

    const body = (await request.json()) as {
      organisationId?: string;
      products?: string[];
      reason?: string;
      expiresAt?: string | null;
    };
    const organisationId = body.organisationId?.trim() ?? '';
    const reason = body.reason?.trim() ?? '';
    if (!organisationId || !reason) {
      return NextResponse.json({ ok: false, error: 'organisation_id_and_reason_required' }, { status: 400 });
    }
    const products = (body.products ?? []).filter((p): p is ForgeniqProduct =>
      (FORGENIQ_PRODUCTS as readonly string[]).includes(p),
    );
    if (products.length === 0) {
      return NextResponse.json({ ok: false, error: 'products_required' }, { status: 400 });
    }

    const { data, error } = await admin
      .from('commercial_entitlement_overrides')
      .insert({
        organisation_id: organisationId,
        products,
        reason,
        granted_by_clerk_user_id: userId,
        expires_at: body.expiresAt ?? null,
      })
      .select('id')
      .single();
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 });

    await admin
      .from('organisations')
      .update({ product_entitlements: products, entitlement_source: 'admin_override' })
      .eq('id', organisationId)
      .neq('entitlement_source', 'legacy_default');

    await logCommercialAudit(admin, {
      organisationId,
      actorClerkUserId: userId,
      eventType: 'entitlement_override_granted',
      payload: { products, overrideId: data.id },
    });

    return NextResponse.json({ ok: true, overrideId: data.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'forbidden';
    return NextResponse.json({ ok: false, error: message }, { status: 403 });
  }
}