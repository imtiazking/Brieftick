import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { logCommercialAudit } from '@/lib/commercial/audit';

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base || 'org'}-${suffix}`;
}

export type CreateOrganisationInput = {
  name: string;
  clerkUserId: string;
};

export type CreateOrganisationResult = {
  organisationId: string;
  slug: string;
  idempotent: boolean;
};

/** Idempotent: if user already owns an org in onboarding, return it. */
export async function provisionCustomerOrganisation(
  admin: SupabaseClient,
  input: CreateOrganisationInput,
): Promise<CreateOrganisationResult> {
  const name = input.name.trim();
  if (!name) throw new Error('invalid_organisation_name');

  const { data: memberships, error: memErr } = await admin
    .from('organisation_memberships')
    .select('organisation_id, role')
    .eq('clerk_user_id', input.clerkUserId)
    .eq('status', 'active');
  if (memErr) throw new Error(memErr.message);

  for (const m of memberships ?? []) {
    const { data: commercial } = await admin
      .from('organisation_commercial')
      .select('onboarding_step, onboarding_data')
      .eq('organisation_id', m.organisation_id)
      .maybeSingle();
    if (commercial && commercial.onboarding_step !== 'complete') {
      const pending = commercial.onboarding_data as { name?: string };
      if (pending?.name === name || m.role === 'OWNER') {
        const { data: org } = await admin.from('organisations').select('slug').eq('id', m.organisation_id).maybeSingle();
        return {
          organisationId: m.organisation_id,
          slug: org?.slug ?? '',
          idempotent: true,
        };
      }
    }
  }

  const slug = slugify(name);
  const { data: org, error: orgErr } = await admin
    .from('organisations')
    .insert({
      name,
      slug,
      status: 'active',
      entitlement_source: 'stripe',
      product_entitlements: [],
    })
    .select('id, slug')
    .single();
  if (orgErr) throw new Error(orgErr.message);

  const { error: membershipErr } = await admin.from('organisation_memberships').insert({
    organisation_id: org.id,
    clerk_user_id: input.clerkUserId,
    role: 'OWNER',
    status: 'active',
  });
  if (membershipErr) throw new Error(membershipErr.message);

  const { error: commercialErr } = await admin.from('organisation_commercial').insert({
    organisation_id: org.id,
    onboarding_step: 'organisation',
    onboarding_data: { name },
    subscription_status: 'none',
  });
  if (commercialErr) throw new Error(commercialErr.message);

  await logCommercialAudit(admin, {
    organisationId: org.id,
    eventType: 'organisation_created',
    actorClerkUserId: input.clerkUserId,
    payload: { slug: org.slug },
  });

  return { organisationId: org.id, slug: org.slug, idempotent: false };
}

export async function updateOnboardingStep(
  admin: SupabaseClient,
  organisationId: string,
  step: string,
  patch: Record<string, unknown>,
): Promise<void> {
  const { data: row, error: readErr } = await admin
    .from('organisation_commercial')
    .select('onboarding_data')
    .eq('organisation_id', organisationId)
    .maybeSingle();
  if (readErr) throw new Error(readErr.message);
  if (!row) throw new Error('commercial_record_missing');

  const merged = { ...(row.onboarding_data as Record<string, unknown>), ...patch };
  const { error } = await admin
    .from('organisation_commercial')
    .update({ onboarding_step: step, onboarding_data: merged })
    .eq('organisation_id', organisationId);
  if (error) throw new Error(error.message);
}