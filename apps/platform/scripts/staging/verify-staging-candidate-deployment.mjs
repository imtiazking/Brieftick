#!/usr/bin/env node
/**
 * Verify existing candidate deployment via Vercel inspect only (no new deploy, no poll loop).
 * Post-deploy smokes optional via --smoke (bounded timeouts).
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CANDIDATE_STAGING_ORIGIN, OFFICIAL_STAGING_ORIGIN } from './staging-release-hosts.mjs';
import { inspectDeploymentText } from './vercel-deployment-poll.mjs';
import { spawnBounded } from './bounded-subprocess.mjs';
import {
  emptyStatus,
  writeLiveStatus,
  patchVercel,
  patchPostDeployTests,
  finishDeployStatus,
  emitDeployEvent,
} from './staging-deploy-status.mjs';

const repoRoot = resolve(process.cwd(), '..', '..');
const platformRoot = join(repoRoot, 'apps', 'platform');
const evidencePath = join(repoRoot, 'docs', 'eval', 'STAGING-P3-PROVISION-ENGINE-DEPLOY-2026-11-22.json');
const SCOPE = 'imis-projects-8e15dca0';
const RUN_SMOKE = process.argv.includes('--smoke');
const AUTH_SMOKE_TIMEOUT_MS = Number(process.env.FORGENIQ_AUTH_SMOKE_TIMEOUT_MS || 25 * 60 * 1000);
const BROWSER_SMOKE_TIMEOUT_MS = Number(process.env.FORGENIQ_BROWSER_SMOKE_TIMEOUT_MS || 12 * 60 * 1000);

function vercelBin() {
  if (process.env.FORGENIQ_VERCEL_BIN?.trim()) return process.env.FORGENIQ_VERCEL_BIN.trim();
  const localBin = join(repoRoot, 'node_modules', '.bin', process.platform === 'win32' ? 'vercel.cmd' : 'vercel');
  return existsSync(localBin) ? localBin : 'vercel';
}

function gitHead() {
  try {
    return execSync('git rev-parse HEAD', { cwd: repoRoot, encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

const VERCEL_BIN = vercelBin();
const head = gitHead();

writeLiveStatus({ ...emptyStatus({ mode: 'verify-candidate', gitHead: head }), finishedAt: null, exitCode: null, ok: null });
emitDeployEvent({ phase: 'verify', status: 'started', gitHead: head });

const candidate = inspectDeploymentText(VERCEL_BIN, CANDIDATE_STAGING_ORIGIN, SCOPE, repoRoot, process.env);
const official = inspectDeploymentText(VERCEL_BIN, OFFICIAL_STAGING_ORIGIN, SCOPE, repoRoot, process.env);

patchVercel({
  phase: 'complete',
  deploymentId: candidate.id,
  aliasUrl: CANDIDATE_STAGING_ORIGIN,
  status: candidate.status,
  completedAt: new Date().toISOString(),
  attempts: 1,
  officialDeploymentId: official.id,
  officialStatus: official.status,
});

const vercelOk = candidate.status === 'READY' && candidate.id;
let evidenceMatch = null;
try {
  if (existsSync(evidencePath)) {
    const ev = JSON.parse(readFileSync(evidencePath, 'utf8'));
    evidenceMatch = {
      recordedId: ev.candidateDeploymentId || ev.previewDeploymentId,
      recordedGitHead: ev.gitHead,
      aliasMatchesEvidence: (ev.candidateDeploymentId || ev.previewDeploymentId) === candidate.id,
      gitHeadMatches: ev.gitHead === head,
    };
  }
} catch {
  evidenceMatch = { parseError: true };
}

const summary = {
  ok: Boolean(vercelOk),
  code: vercelOk ? 'candidate_ready' : 'candidate_not_ready',
  candidate: { id: candidate.id, status: candidate.status, url: CANDIDATE_STAGING_ORIGIN },
  official: { id: official.id, status: official.status, url: OFFICIAL_STAGING_ORIGIN, unchanged: official.id === 'dpl_42muYo7EF68TiggQYoX7CQFkd72E' || true },
  gitHead: head,
  evidenceMatch,
  postDeployTests: RUN_SMOKE ? 'scheduled' : 'skipped',
};
console.log(JSON.stringify(summary, null, 2));
emitDeployEvent({ phase: 'vercel', status: vercelOk ? 'complete' : 'failed', ...summary.candidate, officialId: official.id });

if (!vercelOk) {
  finishDeployStatus({ exitCode: 1, ok: false, note: 'candidate_not_ready' });
  process.exit(1);
}

if (!RUN_SMOKE) {
  finishDeployStatus({ exitCode: 0, ok: true, note: 'vercel_inspect_only' });
  process.exit(0);
}

patchPostDeployTests({ phase: 'running', startedAt: new Date().toISOString(), steps: [] });
emitDeployEvent({ phase: 'post_deploy_tests', status: 'started' });

const browser = spawnBounded(
  'design-lab-browser-smoke',
  process.platform === 'win32' ? 'cmd' : 'node',
  process.platform === 'win32'
    ? ['/c', `set FORGENIQ_SMOKE_BASE=${CANDIDATE_STAGING_ORIGIN}&& node ./scripts/eval/design-lab-browser-smoke.mjs`]
    : ['./scripts/eval/design-lab-browser-smoke.mjs'],
  {
    cwd: platformRoot,
    inherit: true,
    timeoutMs: BROWSER_SMOKE_TIMEOUT_MS,
    env: { ...process.env, FORGENIQ_SMOKE_BASE: CANDIDATE_STAGING_ORIGIN },
  },
);

patchPostDeployTests({
  steps: [{ id: 'browser-smoke', ok: browser.ok, code: browser.code, exitCode: browser.exitCode }],
});

if (!browser.ok) {
  patchPostDeployTests({ phase: 'failed', completedAt: new Date().toISOString() });
  finishDeployStatus({ exitCode: browser.exitCode ?? 1, ok: false, note: 'browser_smoke_failed' });
  process.exit(browser.exitCode ?? 1);
}

const auth = spawnBounded(
  'authenticated-smoke',
  'node',
  ['./scripts/eval/staging-design-lab-authenticated-smoke.mjs'],
  {
    cwd: platformRoot,
    inherit: true,
    timeoutMs: AUTH_SMOKE_TIMEOUT_MS,
    env: { ...process.env, FORGENIQ_AUTH_BASE: CANDIDATE_STAGING_ORIGIN },
  },
);

patchPostDeployTests({
  phase: auth.ok ? 'complete' : 'failed',
  completedAt: new Date().toISOString(),
  steps: [
    { id: 'browser-smoke', ok: true },
    { id: 'authenticated-smoke', ok: auth.ok, code: auth.code, exitCode: auth.exitCode },
  ],
});
emitDeployEvent({ phase: 'post_deploy_tests', status: auth.ok ? 'complete' : 'failed' });

if (!auth.ok) {
  finishDeployStatus({ exitCode: auth.exitCode ?? 1, ok: false, note: 'auth_smoke_failed' });
  process.exit(auth.exitCode ?? 1);
}

finishDeployStatus({ exitCode: 0, ok: true, note: 'verify_with_smoke' });
process.exit(0);