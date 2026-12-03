/**
 * Canonical staging migration order (repo files + lifecycle split).
 * Names must match apply_migration `name` for skip detection via Management API.
 */
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(__dir, '..', '..', 'supabase', 'migrations');

export const STAGING_MIGRATION_STEPS = [
  { name: '20260322140000_platform_identity', path: join(migrationsDir, '20260322140000_platform_identity.sql') },
  { name: '20260322150000_ri_reference', path: join(migrationsDir, '20260322150000_ri_reference.sql') },
  // Full lifecycle split (replaces monolithic file for partial-retry safety)
  { name: '20260322150100_ri_lifecycle_core', path: join(__dir, '_lifecycle_part1.sql') },
  { name: '20260322150100_ri_lifecycle_rest', path: join(__dir, '_lifecycle_part2.sql') },
  { name: '20260322150200_ri_rls', path: join(migrationsDir, '20260322150200_ri_rls.sql') },
  { name: '20260323160000_ri_ingestion', path: join(migrationsDir, '20260323160000_ri_ingestion.sql') },
  { name: '20260324170000_ri_ingestion_operations', path: join(migrationsDir, '20260324170000_ri_ingestion_operations.sql') },
  { name: '20260325120000_ri_ai', path: join(migrationsDir, '20260325120000_ri_ai.sql') },
  { name: '20260325130000_ri_ai_lineage', path: join(migrationsDir, '20260325130000_ri_ai_lineage.sql') },
  { name: '20260325140000_ri_ask_ri', path: join(migrationsDir, '20260325140000_ri_ask_ri.sql') },
  { name: 'phase8_security_hardening', path: join(migrationsDir, '20261025100000_phase8_security_hardening.sql') },
  { name: '20261026120000_ri_source_snapshots', path: join(migrationsDir, '20261026120000_ri_source_snapshots.sql') },
  { name: '20261026140000_ri_extraction_revisions', path: join(migrationsDir, '20261026140000_ri_extraction_revisions.sql') },
  {
    name: '20261028153000_ri_source_monitoring_config_atomic',
    path: join(migrationsDir, '20261028153000_ri_source_monitoring_config_atomic.sql'),
  },
  {
    name: '20261106120000_risk_control_evidence_metadata_provenance',
    path: join(migrationsDir, '20261106120000_risk_control_evidence_metadata_provenance.sql'),
  },
  {
    name: '20261125180000_stage2_impact_per_obligation_unique',
    path: join(migrationsDir, '20261125180000_stage2_impact_per_obligation_unique.sql'),
  },
  {
    name: '20261125194500_compliance_lifecycle_stages_3_5',
    path: join(migrationsDir, '20261125194500_compliance_lifecycle_stages_3_5.sql'),
  },
  {
    name: '20261125200000_impact_assessment_risk_links_rls',
    path: join(migrationsDir, '20261125200000_impact_assessment_risk_links_rls.sql'),
  },
  {
    name: '20261126013000_lab_ai_shared_spend_guard',
    path: join(migrationsDir, '20261126013000_lab_ai_shared_spend_guard.sql'),
  },
  {
    name: '20261126014500_lab_ai_shared_spend_revoke_client_execute',
    path: join(migrationsDir, '20261126014500_lab_ai_shared_spend_revoke_client_execute.sql'),
  },
  {
    name: '20261126020000_lab_ai_spend_reservation_recovery',
    path: join(migrationsDir, '20261126020000_lab_ai_spend_reservation_recovery.sql'),
  },
  {
    name: '20261126120000_lab_ai_spend_usage_categories_and_recovery_v2',
    path: join(migrationsDir, '20261126120000_lab_ai_spend_usage_categories_and_recovery_v2.sql'),
  },
  {
    name: '20261126180000_ai_execution_run_ledger',
    path: join(migrationsDir, '20261126180000_ai_execution_run_ledger.sql'),
  },
  {
    name: '20261126190000_ai_execution_run_ledger_inflight_guard',
    path: join(migrationsDir, '20261126190000_ai_execution_run_ledger_inflight_guard.sql'),
  },
  {
    name: '20261126200000_obligation_open_atomic_stage2',
    path: join(migrationsDir, '20261126200000_obligation_open_atomic_stage2.sql'),
  },
  {
    name: '20261127083000_reviewer_stage2_approval_pin',
    path: join(migrationsDir, '20261127083000_reviewer_stage2_approval_pin.sql'),
  },
  {
    name: '20261128120000_organisation_product_entitlements',
    path: join(migrationsDir, '20261128120000_organisation_product_entitlements.sql'),
  },
  {
    name: '20261128150000_commercial_platform',
    path: join(migrationsDir, '20261128150000_commercial_platform.sql'),
  },
  {
    name: '20261202160000_ri_manual_calendar_events',
    path: join(migrationsDir, '20261202160000_ri_manual_calendar_events.sql'),
  },
];

/** Legacy MCP names that may exist without full DDL — do not treat as complete. */
export const LEGACY_PLACEHOLDER_NAMES = new Set([
  '20260322150100_ri_lifecycle_part1',
]);

export function assertManifestFilesExist() {
  for (const step of STAGING_MIGRATION_STEPS) {
    if (!existsSync(step.path)) {
      throw new Error(`Missing migration file for ${step.name}: ${step.path}`);
    }
  }
}
