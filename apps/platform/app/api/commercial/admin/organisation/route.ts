import { NextResponse } from 'next/server';
import { requireOrganisation } from '@/lib/auth/require-organisation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isCommercialPlatformEnabled } from '@/lib/commercial/config';
import { requireUser } from '@/lib/auth/session';
import { requireOrgAdmin } from '@/lib/commercial/access';

export async function GET() {
  if (!isCommercialPlatformEnabled()) {
    return NextResponse.json({ ok: false, error: 'commercial_disabled' }, { status: 404 });
  }
  try {
    await requireUser();
    await requireOrgAdmin();
    const { organisationId, organisationName, role } = await requireOrganisation();
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false, error: 'supabase_unavailable' }, { status: 503 });

    const [{ data: org }, { data: members }, { data: invites }] = await Promise.all([
      supabase.from('organisations').select('id, name, slug, status, product_entitlements, entitlement_source').eq('id', organisationId).maybeSingle(),
      supabase
        .from('organisation_memberships')
        .select('id, clerk_user_id, role, status, updated_at')
        .eq('organisation_id', organisationId)
        .neq('status', 'removed'),
      supabase
        .from('organisation_invitations')
        .select('id, email, role, status, created_at')
        .eq('organisation_id', organisationId)
        .order('created_at', { ascending: false })
        .limit(50),
    ]);

    return NextResponse.json({
      ok: true,
      organisation: org,
      organisationName,
      role,
      members: members ?? [],
      invitations: invites ?? [],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown_error';
    return NextResponse.json({ ok: false, error: message }, { status: message === 'organisation_admin_required' ? 403 : 401 });
  }
}