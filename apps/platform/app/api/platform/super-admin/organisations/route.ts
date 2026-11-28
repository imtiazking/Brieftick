import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { requirePlatformOperator } from '@/lib/auth/platform-operator';
import { isCommercialPlatformEnabled } from '@/lib/commercial/config';
import { logCommercialAudit } from '@/lib/commercial/audit';

export async function GET(request: Request) {
  if (!isCommercialPlatformEnabled()) {
    return NextResponse.json({ ok: false, error: 'commercial_disabled' }, { status: 404 });
  }
  try {
    const { userId } = await requirePlatformOperator();
    const admin = createSupabaseAdminClient();
    if (!admin) return NextResponse.json({ ok: false, error: 'admin_unavailable' }, { status: 503 });

    const url = new URL(request.url);
    const q = url.searchParams.get('q')?.trim();
    const limit = Math.min(100, Number(url.searchParams.get('limit')) || 50);

    let query = admin
      .from('organisations')
      .select('id, name, slug, status, product_entitlements, entitlement_source, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (q) {
      query = query.or(`name.ilike.%${q}%,slug.ilike.%${q}%`);
    }
    const { data, error } = await query;
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 502 });

    await logCommercialAudit(admin, {
      actorClerkUserId: userId,
      eventType: 'super_admin_list_orgs',
      payload: { q: q ?? null, count: data?.length ?? 0 },
    });

    return NextResponse.json({ ok: true, organisations: data ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'forbidden';
    return NextResponse.json({ ok: false, error: message }, { status: message === 'platform_operator_required' ? 403 : 401 });
  }
}