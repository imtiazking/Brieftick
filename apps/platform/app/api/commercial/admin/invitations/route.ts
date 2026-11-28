import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isCommercialPlatformEnabled } from '@/lib/commercial/config';
import { requireOrgAdmin } from '@/lib/commercial/access';
import { logCommercialAudit } from '@/lib/commercial/audit';
import type { PlatformRole } from '@/lib/roles';

export async function POST(request: Request) {
  if (!isCommercialPlatformEnabled()) {
    return NextResponse.json({ ok: false, error: 'commercial_disabled' }, { status: 404 });
  }
  try {
    const { userId, organisationId } = await requireOrgAdmin();
    const admin = createSupabaseAdminClient();
    if (!admin) return NextResponse.json({ ok: false, error: 'admin_unavailable' }, { status: 503 });

    const body = (await request.json()) as { email?: string; role?: PlatformRole };
    const email = body.email?.trim().toLowerCase() ?? '';
    if (!email) return NextResponse.json({ ok: false, error: 'email_required' }, { status: 400 });
    const role = body.role ?? 'VIEWER';

    const { data: prior } = await admin
      .from('organisation_invitations')
      .select('id')
      .eq('organisation_id', organisationId)
      .eq('email', email)
      .maybeSingle();
    const inviteRow = {
      organisation_id: organisationId,
      email,
      role,
      invited_by_clerk_user_id: userId,
      status: 'pending' as const,
    };
    const { data, error } = prior?.id
      ? await admin
          .from('organisation_invitations')
          .update(inviteRow)
          .eq('id', prior.id)
          .select('id, email, role, status')
          .single()
      : await admin.from('organisation_invitations').insert(inviteRow).select('id, email, role, status').single();
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 });

    await logCommercialAudit(admin, {
      organisationId,
      actorClerkUserId: userId,
      eventType: 'invitation_created',
      payload: { email, role },
    });

    return NextResponse.json({ ok: true, invitation: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown_error';
    return NextResponse.json({ ok: false, error: message }, { status: message === 'organisation_admin_required' ? 403 : 401 });
  }
}

export async function DELETE(request: Request) {
  if (!isCommercialPlatformEnabled()) {
    return NextResponse.json({ ok: false, error: 'commercial_disabled' }, { status: 404 });
  }
  try {
    const { userId, organisationId } = await requireOrgAdmin();
    const admin = createSupabaseAdminClient();
    if (!admin) return NextResponse.json({ ok: false, error: 'admin_unavailable' }, { status: 503 });

    const body = (await request.json()) as { invitationId?: string };
    if (!body.invitationId) return NextResponse.json({ ok: false, error: 'invitation_id_required' }, { status: 400 });

    const { error } = await admin
      .from('organisation_invitations')
      .update({ status: 'cancelled' })
      .eq('organisation_id', organisationId)
      .eq('id', body.invitationId);
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 });

    await logCommercialAudit(admin, {
      organisationId,
      actorClerkUserId: userId,
      eventType: 'invitation_cancelled',
      payload: { invitationId: body.invitationId },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown_error';
    return NextResponse.json({ ok: false, error: message }, { status: 403 });
  }
}