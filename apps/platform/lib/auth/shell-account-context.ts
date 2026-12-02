import 'server-only';

import { auth, currentUser } from '@clerk/nextjs/server';
import { loadOrganisationShellContext } from '@/lib/auth/require-organisation';
import { isClerkConfigured } from '@/lib/env';
import type { PlatformRole } from '@/lib/roles';

export type ShellAccountContext = {
  email: string | null;
  organisationId: string | null;
  organisationName: string | null;
  role: PlatformRole | null;
  selectionRequired: boolean;
};

export async function loadShellAccountContext(): Promise<ShellAccountContext | null> {
  if (!isClerkConfigured()) return null;
  let userId: string | null | undefined;
  try {
    ({ userId } = await auth());
  } catch {
    // Next dev can render app/page before middleware context is attached (Clerk PERF-006 probes).
    if (process.env.NODE_ENV === 'development') return null;
    // `next build` static generation has no Clerk request context — allow review builds with Clerk configured.
    if (process.env.NEXT_PHASE === 'phase-production-build') return null;
    throw new Error('Clerk auth unavailable');
  }
  if (!userId) return null;
  const clerkUser = await currentUser();
  if (!clerkUser) return null;

  const email =
    clerkUser.primaryEmailAddress?.emailAddress ??
    clerkUser.emailAddresses[0]?.emailAddress ??
    null;

  const org = await loadOrganisationShellContext();
  const active = org.active;

  return {
    email,
    organisationId: active?.organisationId ?? null,
    organisationName: active?.organisationName ?? null,
    role: active?.role ?? null,
    selectionRequired: org.selectionRequired,
  };
}
