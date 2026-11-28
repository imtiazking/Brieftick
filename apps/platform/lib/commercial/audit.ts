import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';

export async function logCommercialAudit(
  admin: SupabaseClient,
  event: {
    organisationId?: string | null;
    eventType: string;
    actorClerkUserId?: string | null;
    payload?: Record<string, unknown>;
  },
): Promise<void> {
  const { error } = await admin.from('commercial_audit_events').insert({
    organisation_id: event.organisationId ?? null,
    event_type: event.eventType,
    actor_clerk_user_id: event.actorClerkUserId ?? null,
    payload: event.payload ?? {},
  });
  if (error) throw new Error(error.message);
}