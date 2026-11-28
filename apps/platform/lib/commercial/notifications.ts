import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { createTenantNotification } from '@/lib/ri/services/tenant-notifications';

/** Staging-only in-app notifications (no external email). */
export async function notifyCommercialEvent(
  admin: SupabaseClient,
  organisationId: string,
  actorUserId: string,
  kind: string,
  title: string,
  body: string,
): Promise<void> {
  await createTenantNotification(admin, {
    organisationId,
    createdByUserId: actorUserId,
    notificationType: 'OPERATIONAL',
    severity: 'LOW',
    title,
    message: body,
    payload: { commercialKind: kind },
    linkPath: '/account',
  });
}