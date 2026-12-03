import type { PlatformRole } from '@/lib/roles';
import { roleAtLeast } from '@/lib/roles';

export type RiAction =
  | 'ri:read'
  | 'triage:read'
  | 'triage:write'
  | 'applicability:read'
  | 'applicability:write'
  | 'change:read'
  | 'change:write'
  | 'impact:read'
  | 'impact:write'
  | 'impact:submit'
  | 'impact:review'
  | 'impact:approve'
  | 'obligation:read'
  | 'obligation:write'
  | 'obligation:review'
  | 'policy:read'
  | 'policy:write'
  | 'risk:read'
  | 'risk:write'
  | 'risk:submit'
  | 'risk:approve'
  | 'control:read'
  | 'control:write'
  | 'control:submit'
  | 'control:approve'
  | 'assurance:submit'
  | 'assurance:approve'
  | 'action:read'
  | 'action:write'
  | 'evidence:read'
  | 'evidence:write'
  | 'finding:read'
  | 'finding:write'
  | 'finding:close'
  | 'assurance:read'
  | 'assurance:write'
  | 'ingestion:read'
  | 'ingestion:acknowledge'
  | 'ingestion:run_test'
  | 'ai:read'
  | 'ai:request'
  | 'ai:review'
  | 'ai:governance'
  | 'ask-ri:read'
  | 'calendar:read'
  | 'calendar:write';

const MATRIX: Record<RiAction, PlatformRole> = {
  'ri:read': 'VIEWER',
  'triage:read': 'VIEWER',
  'triage:write': 'ANALYST',
  'applicability:read': 'VIEWER',
  'applicability:write': 'ANALYST',
  'change:read': 'VIEWER',
  'change:write': 'ANALYST',
  'impact:read': 'VIEWER',
  'impact:write': 'ANALYST',
  'impact:submit': 'ANALYST',
  'impact:review': 'REVIEWER',
  'impact:approve': 'COMPLIANCE_MANAGER',
  'obligation:read': 'VIEWER',
  'obligation:write': 'ANALYST',
  'obligation:review': 'REVIEWER',
  'policy:read': 'VIEWER',
  'policy:write': 'ANALYST',
  'risk:read': 'VIEWER',
  'risk:write': 'ANALYST',
  'risk:submit': 'ANALYST',
  'risk:approve': 'COMPLIANCE_MANAGER',
  'control:read': 'VIEWER',
  'control:write': 'ANALYST',
  'control:submit': 'ANALYST',
  'control:approve': 'COMPLIANCE_MANAGER',
  'assurance:submit': 'ANALYST',
  'assurance:approve': 'COMPLIANCE_MANAGER',
  'action:read': 'VIEWER',
  'action:write': 'ANALYST',
  'evidence:read': 'VIEWER',
  'evidence:write': 'ANALYST',
  'finding:read': 'VIEWER',
  'finding:write': 'ANALYST',
  'finding:close': 'COMPLIANCE_MANAGER',
  'assurance:read': 'VIEWER',
  'assurance:write': 'COMPLIANCE_MANAGER',
  'ingestion:read': 'COMPLIANCE_MANAGER',
  'ingestion:acknowledge': 'COMPLIANCE_MANAGER',
  'ingestion:run_test': 'COMPLIANCE_MANAGER',
  'ai:read': 'VIEWER',
  'ai:request': 'ANALYST',
  'ai:review': 'REVIEWER',
  'ai:governance': 'COMPLIANCE_MANAGER',
  'ask-ri:read': 'VIEWER',
  'calendar:read': 'VIEWER',
  'calendar:write': 'ANALYST',
};

export function canRi(role: PlatformRole | null | undefined, action: RiAction): boolean {
  if (!role) return false;
  const minimum = MATRIX[action];
  return roleAtLeast(role, minimum);
}

export function assertCanRi(role: PlatformRole | null | undefined, action: RiAction): void {
  if (!canRi(role, action)) {
    throw new Error('insufficient_role');
  }
}
