import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { requireUser } from '@/lib/auth/session';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isCommercialPlatformEnabled } from '@/lib/commercial/config';
import { provisionCustomerOrganisation } from '@/lib/commercial/onboarding';
import { ACTIVE_ORG_COOKIE } from '@/lib/auth/active-organisation';
import { notifyCommercialEvent } from '@/lib/commercial/notifications';

export async function POST(request: Request) {
  if (!isCommercialPlatformEnabled()) {
    return NextResponse.json({ ok: false, error: 'commercial_disabled' }, { status: 404 });
  }
  try {
    const { userId } = await requireUser();
    const admin = createSupabaseAdminClient();
    if (!admin) return NextResponse.json({ ok: false, error: 'admin_unavailable' }, { status: 503 });

    const body = (await request.json()) as { name?: string };
    const result = await provisionCustomerOrganisation(admin, {
      name: body.name?.trim() ?? '',
      clerkUserId: userId,
    });

    const store = await cookies();
    store.set(ACTIVE_ORG_COOKIE, result.organisationId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });

    await notifyCommercialEvent(
      admin,
      result.organisationId,
      userId,
      'onboarding_welcome',
      'Welcome to FORGENIQ',
      'Your organisation workspace has been created. Continue onboarding to activate products.',
    );

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown_error';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}