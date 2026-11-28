import 'server-only';

import { requireUser } from '@/lib/auth/session';
import { requireOrganisation } from '@/lib/auth/require-organisation';
import { queryMembershipsForClerkUser } from '@/lib/auth/membership-query';
import type { PlatformRole } from '@/lib/roles';

export async function requireOrgAdmin(): Promise<{ userId: string; organisationId: string; role: PlatformRole }> {
  const { userId } = await requireUser();
  const { organisationId } = await requireOrganisation();
  const membershipQuery = await queryMembershipsForClerkUser(userId);
  if (!membershipQuery.ok) throw new Error(membershipQuery.reason);
  const membership = membershipQuery.memberships.find(
    (m) => m.organisationId === organisationId && m.status === 'active',
  );
  if (!membership) throw new Error('organisation_not_member');
  if (membership.role !== 'OWNER' && membership.role !== 'ADMIN') {
    throw new Error('organisation_admin_required');
  }
  return { userId, organisationId, role: membership.role };
}