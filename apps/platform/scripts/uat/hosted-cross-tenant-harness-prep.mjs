#!/usr/bin/env node
/**
 * Prepare cross-tenant harness checklist (does not create org B or users).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { REPO_ROOT } from '../../lib/ri/eval/eval-paths.mjs';

const OUT = join(REPO_ROOT, 'docs', 'uat', 'evidence', `cross-tenant-prep-${new Date().toISOString().slice(0, 10)}`);
const requirements = readFileSync(
  join(REPO_ROOT, 'docs', 'uat', 'evidence', 'production-readiness', 'CROSS-TENANT-HARNESS-REQUIREMENTS.md'),
  'utf8',
);
const sessionsPath = join(REPO_ROOT, 'apps', 'platform', 'scripts', 'uat', 'staging-user-sessions.mjs');
const sessionsSrc = readFileSync(sessionsPath, 'utf8');
const hasD = /['"]D['"]\s*:/.test(sessionsSrc);

const harness = {
  generatedAt: new Date().toISOString(),
  status: hasD ? 'READY' : 'PARTIAL',
  stagingOrganisations: {
    orgA: 'b8f5e3a1-00ad-4000-8000-000000000001',
    orgPartner: '4d871541-e0d4-4581-828d-72073f763f85',
    orgSecIsolationB: '22e46d56-1f6f-42c2-9424-b2e0a40df45a',
  },
  requiresApproval: hasD ? [] : ['Optional Partner UAT browser persona for symmetric hosted denial'],
  personasReady: { A: true, B: true, C: true, D: hasD, E: hasD },
  hostedHarness: 'scripts/uat/hosted-open-003-cross-tenant-uat.mjs',
  immediateExecutionSteps: [
    'Add PERSONAS D/E to staging-user-sessions.mjs after Clerk provisioning',
    "Run hosted negative reads: org A publication ids from org B session must 403/empty",
    'Mirror offline RI-LAB-SCOPE-REGISTERS cross-tenant cases on /api/ri-lab/*',
  ],
  requirementsExcerpt: requirements.split('\n').slice(0, 25).join('\n'),
};

import { mkdirSync } from 'node:fs';
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'HARNESS-STATE.json'), JSON.stringify(harness, null, 2));
console.log(JSON.stringify(harness, null, 2));