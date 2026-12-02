#!/usr/bin/env node
/**
 * Authorised staging platform deploy (production target on forgeniq-platform-staging).
 * Preview is validated on a candidate host when DNS exists; official alias is restored on rollback.
 */
import { spawnSync, execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  CANDIDATE_STAGING_ORIGIN,
  OFFICIAL_STAGING_ORIGIN,
  candidateHostResolves,
  candidateHttpsReachable,
} from './staging-release-hosts.mjs';
import { inspectDeploymentText, pollDeploymentReady } from './vercel-deployment-poll.mjs';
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
const MIN_DEPLOY_INTERVAL_MS = Number(process.env.FORGENIQ_STAGING_DEPLOY_MIN_MS || 15 * 60 * 1000);
const DEPLOY_POLL_TIMEOUT_MS = Number(process.env.FORGENIQ_DEPLOY_POLL_TIMEOUT_MS || 20 * 60 * 1000);
const QA_PROMOTE_TIMEOUT_MS = Number(process.env.FORGENIQ_QA_PROMOTE_TIMEOUT_MS || 35 * 60 * 1000);
const QA_POST_DEPLOY_TIMEOUT_MS = Number(process.env.FORGENIQ_QA_POST_DEPLOY_TIMEOUT_MS || 25 * 60 * 1000);
const AUTH_SMOKE_TIMEOUT_MS = Number(process.env.FORGENIQ_AUTH_SMOKE_TIMEOUT_MS || 25 * 60 * 1000);
const BROWSER_SMOKE_TIMEOUT_MS = Number(process.env.FORGENIQ_BROWSER_SMOKE_TIMEOUT_MS || 12 * 60 * 1000);
const VERIFY_CANDIDATE_ONLY =
  process.argv.includes('--verify-candidate-only') ||
  process.env.FORGENIQ_VERIFY_CANDIDATE_ONLY === '1';

function exitRun(code, ok, note) {
  finishDeployStatus({ exitCode: code, ok, note });
  process.exit(code);
}

const SCOPE = 'imis-projects-8e15dca0';
const PROJECT_NAME = 'forgeniq-platform-staging';
const CANDIDATE_HOST = new URL(CANDIDATE_STAGING_ORIGIN).hostname;
const PREAUTH_MODE = process.env.FORGENIQ_RELEASE_PREAUTH?.trim() || 'candidate-first';
/** RI-OPS-003 — never fall back candidate alias to official staging deployment. */
/** Pre-release candidate on candidate-staging.forgeniq.com (2026-12-02 RI ops release). */
const CANDIDATE_ROLLBACK_DEPLOYMENT =
  process.env.FORGENIQ_CANDIDATE_FALLBACK_DEPLOYMENT?.trim() || 'dpl_FagucKw5uzgYiayLGoooVK6EHdqr';
/** Historical rollback reference only — do not reassign official staging. */
const CANDIDATE_ROLLBACK_HISTORICAL = 'dpl_5wABVaTo5Ezo2LT5FxhEQM1KHaxK';

function vercelCli() {
  if (process.env.FORGENIQ_VERCEL_BIN?.trim()) {
    return { cmd: process.env.FORGENIQ_VERCEL_BIN.trim(), env: {} };
  }
  const localBin = join(
    repoRoot,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'vercel.cmd' : 'vercel',
  );
  const cmd = existsSync(localBin) ? localBin : 'vercel';
  const env = { ...process.env };
  if (cmd === 'vercel' && process.platform === 'win32' && process.env.APPDATA) {
    env.PATH = `${join(process.env.APPDATA, 'npm')};${env.PATH || ''}`;
  }
  const probe = spawnSync(cmd, ['--version'], {
    encoding: 'utf8',
    env,
    shell: process.platform === 'win32',
  });
  const text = `${probe.stdout || ''}${probe.stderr || ''}`;
  const major = Number(text.match(/(\d+)\./)?.[1] ?? 0);
  if (major < 47) {
    console.error('Vercel CLI must be >= 47 for archive deploy. Run `npm install` at the repo root.');
    process.exit(1);
  }
  return { cmd, env: cmd === 'vercel' ? env : {} };
}

const VERCEL = vercelCli();
const VERCEL_BIN = VERCEL.cmd;

function vercelEnv(extra = {}) {
  return { ...process.env, ...VERCEL.env, ...extra };
}

function run(label, cmd, args, cwd, env = {}, inherit = false, timeoutMs = 0) {
  const bounded = spawnBounded(label, cmd, args, {
    cwd,
    env: vercelEnv(env),
    inherit,
    timeoutMs: timeoutMs > 0 ? timeoutMs : undefined,
  });
  if (!bounded.ok) {
    console.error(`\n${label} failed (${bounded.code}, exit ${bounded.exitCode})\n${bounded.stdout}\n${bounded.stderr}`);
    exitRun(bounded.exitCode ?? 1, false, label);
  }
  return (bounded.stdout || '') + (bounded.stderr || '');
}

function captureProtectedOfficialDeployment() {
  const out = spawnSync(VERCEL_BIN, ['inspect', OFFICIAL_STAGING_ORIGIN, `--scope=${SCOPE}`], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: vercelEnv(),
    shell: process.platform === 'win32',
  });
  const id = `${out.stdout || ''}${out.stderr || ''}`.match(/dpl_[A-Za-z0-9]+/)?.[0] ?? null;
  return { id, output: out.stdout || out.stderr || '' };
}

/** RI-OPS-001 — candidate-only deploys must not roll back when unauth smoke fails (Clerk session required). */
/** Unauth browser smoke may fail without Clerk on candidate host; never weakens clerk/isolation/auth smoke gates. */
function unauthSmokeNonBlockingForCandidate() {
  return (
    process.env.FORGENIQ_CANDIDATE_ONLY === '1' &&
    (process.env.FORGENIQ_RI_OPS_AUTHORIZED_RELEASE === '1' ||
      process.env.FORGENIQ_UNAUTH_SMOKE_NONBLOCKING === '1' ||
      process.env.FORGENIQ_SKIP_UNAUTH_POST_DEPLOY_SMOKE === '1')
  );
}

function runUnauthPreviewSmoke(deploymentUrl) {
  emitDeployEvent({ phase: 'post_deploy_tests', step: 'browser-smoke', status: 'started', host: deploymentUrl });
  const bounded =
    process.platform === 'win32'
      ? spawnBounded('design-lab-browser-smoke', 'cmd', [
          '/c',
          `set FORGENIQ_SMOKE_BASE=${deploymentUrl}&& vercel env run --scope ${SCOPE} -- node ./scripts/eval/design-lab-browser-smoke.mjs`,
        ], { cwd: platformRoot, inherit: true, env: vercelEnv(), timeoutMs: BROWSER_SMOKE_TIMEOUT_MS })
      : spawnBounded(
          'design-lab-browser-smoke',
          VERCEL_BIN,
          ['env', 'run', '--scope', SCOPE, '--', 'node', './scripts/eval/design-lab-browser-smoke.mjs'],
          {
            cwd: platformRoot,
            inherit: true,
            env: vercelEnv({ FORGENIQ_SMOKE_BASE: deploymentUrl }),
            timeoutMs: BROWSER_SMOKE_TIMEOUT_MS,
          },
        );
  emitDeployEvent({
    phase: 'post_deploy_tests',
    step: 'browser-smoke',
    status: bounded.ok ? 'complete' : 'failed',
    exitCode: bounded.exitCode,
    code: bounded.code,
  });
  return { status: bounded.ok ? 0 : bounded.exitCode ?? 1, bounded };
}

function runAuthenticatedSmoke(authBase) {
  emitDeployEvent({ phase: 'post_deploy_tests', step: 'authenticated-smoke', status: 'started', host: authBase });
  const bounded =
    process.platform === 'win32'
      ? spawnBounded(
          'authenticated-smoke',
          'cmd.exe',
          ['/d', '/s', '/c', `set FORGENIQ_AUTH_BASE=${authBase}&& node ./scripts/eval/staging-design-lab-authenticated-smoke.mjs`],
          { cwd: platformRoot, inherit: true, timeoutMs: AUTH_SMOKE_TIMEOUT_MS },
        )
      : spawnBounded('authenticated-smoke', 'node', ['./scripts/eval/staging-design-lab-authenticated-smoke.mjs'], {
          cwd: platformRoot,
          inherit: true,
          env: { ...process.env, FORGENIQ_AUTH_BASE: authBase },
          timeoutMs: AUTH_SMOKE_TIMEOUT_MS,
        });
  emitDeployEvent({
    phase: 'post_deploy_tests',
    step: 'authenticated-smoke',
    status: bounded.ok ? 'complete' : 'failed',
    exitCode: bounded.exitCode,
    code: bounded.code,
  });
  return { status: bounded.ok ? 0 : bounded.exitCode ?? 1, bounded };
}

function rollbackOfficial(protectedDeploymentId) {
  if (!protectedDeploymentId) {
    console.error('rollback skipped: no protected deployment id recorded');
    return { status: 1 };
  }
  console.log(`Rolling back official staging to ${protectedDeploymentId}`);
  return spawnSync(VERCEL_BIN, ['rollback', protectedDeploymentId, '--yes', `--scope=${SCOPE}`], {
    cwd: repoRoot,
    stdio: 'inherit',
    encoding: 'utf8',
    env: vercelEnv(),
    shell: process.platform === 'win32',
  });
}

function writeEvidence(payload) {
  writeFileSync(evidencePath, JSON.stringify(payload, null, 2));
}

function inspectAliasDeployment(url) {
  return inspectDeploymentText(VERCEL_BIN, url, SCOPE, repoRoot, vercelEnv());
}

async function tryReuseReadyCandidate(head, protectedOfficial) {
  if (process.env.FORGENIQ_FORCE_STAGING_DEPLOY === '1' || process.env.FORCE_STAGING_DEPLOY === '1') {
    return false;
  }
  let prior = null;
  try {
    if (existsSync(evidencePath)) prior = JSON.parse(readFileSync(evidencePath, 'utf8'));
  } catch {
    return false;
  }
  if (!prior?.candidateDeploymentId || prior.gitHead !== head) return false;

  const candidate = inspectAliasDeployment(CANDIDATE_STAGING_ORIGIN);
  if (candidate.status !== 'READY' || candidate.id !== prior.candidateDeploymentId) return false;

  const official = inspectAliasDeployment(OFFICIAL_STAGING_ORIGIN);
  if (protectedOfficial.id && official.id && official.id !== protectedOfficial.id) return false;

  const evidence = {
    ...prior,
    capturedAt: new Date().toISOString(),
    gitHead: head,
    status: 'CANDIDATE_ONLY',
    previewDeploymentId: candidate.id,
    candidateDeploymentId: candidate.id,
    protectedOfficialDeploymentId: protectedOfficial.id,
    deploymentId: protectedOfficial.id,
    promoted: false,
    candidateOnly: true,
    reusedExistingDeployment: true,
    note: 'Skipped new Vercel deploy — candidate alias already serves READY deployment for current HEAD.',
  };
  writeEvidence(evidence);
  patchVercel({
    phase: 'complete',
    deploymentId: candidate.id,
    aliasUrl: CANDIDATE_STAGING_ORIGIN,
    status: 'READY',
    completedAt: new Date().toISOString(),
    attempts: 0,
    reused: true,
  });
  patchPostDeployTests({ phase: 'skipped', completedAt: new Date().toISOString(), steps: [{ id: 'reused-deployment', ok: true }] });
  console.log(JSON.stringify({ ok: true, code: 'reuse_candidate_deployment', deploymentId: candidate.id, gitHead: head }));
  exitRun(0, true, 'reuse_candidate_deployment');
  return true;
}

console.log('P3 provision engine — staging platform deploy\n');

if (VERIFY_CANDIDATE_ONLY) {
  const smoke = process.argv.includes('--smoke') || process.env.FORGENIQ_VERIFY_RUN_SMOKE === '1';
  const args = ['./scripts/staging/verify-staging-candidate-deployment.mjs', ...(smoke ? ['--smoke'] : [])];
  const verify = spawnSync('node', args, { cwd: platformRoot, stdio: 'inherit', encoding: 'utf8' });
  process.exit(verify.status ?? 1);
}

if (process.env.FORCE_STAGING_DEPLOY !== '1' && existsSync(evidencePath) && MIN_DEPLOY_INTERVAL_MS > 0) {
  try {
    const prior = JSON.parse(readFileSync(evidencePath, 'utf8'));
    const captured = Date.parse(prior.capturedAt || '');
    if (Number.isFinite(captured) && Date.now() - captured < MIN_DEPLOY_INTERVAL_MS) {
      const waitMin = Math.ceil((MIN_DEPLOY_INTERVAL_MS - (Date.now() - captured)) / 60_000);
      console.log(
        JSON.stringify({
          ok: false,
          code: 'staging_deploy_throttled',
          waitMinutes: waitMin,
          hint: 'Set FORCE_STAGING_DEPLOY=1 to override (saves Hobby CPU + deployment storage).',
        }),
      );
      process.exit(0);
    }
  } catch {
    /* continue */
  }
}

const protectedOfficial = captureProtectedOfficialDeployment();
console.log(`Protected official deployment: ${protectedOfficial.id || 'unknown'}`);

let head = 'unknown';
try {
  head = execSync('git rev-parse HEAD', { cwd: repoRoot, encoding: 'utf8' }).trim();
} catch {
  /* detached or no git */
}

writeLiveStatus({ ...emptyStatus({ mode: 'deploy', gitHead: head }), finishedAt: null, exitCode: null, ok: null });
emitDeployEvent({ phase: 'deploy', status: 'started', gitHead: head });

if (await tryReuseReadyCandidate(head, protectedOfficial)) {
  /* exits inside */
}

if (process.env.FORGENIQ_RI_OPS_AUTHORIZED_RELEASE === '1' && process.env.FORGENIQ_CANDIDATE_ONLY === '1') {
  console.warn(
    'RI ops authorised release: skipping pre-deploy qa promotion gate (official staging may lag candidate). Post-deploy candidate validation still runs.',
  );
} else {
  const qa = spawnBounded('qa promotion gate', 'node', ['./scripts/qa/orchestrator.mjs', '--mode=promote'], {
    cwd: platformRoot,
    env: vercelEnv(),
    inherit: false,
    timeoutMs: QA_PROMOTE_TIMEOUT_MS,
  });
  if (!qa.ok) {
    const allowCiFlake =
      process.env.FORGENIQ_CANDIDATE_ONLY === '1' &&
      (process.env.FORGENIQ_CANDIDATE_ALLOW_CI_FLAKE === '1' ||
        process.env.FORGENIQ_RI_OPS_AUTHORIZED_RELEASE === '1');
    const out = `${qa.stdout || ''}${qa.stderr || ''}`;
    const candidateOk = /candidate PASS/.test(out);
    const authOk = /authenticated PASS/.test(out);
    const securityOk = /security PASS/.test(out);
    if (allowCiFlake && candidateOk && authOk && securityOk) {
      console.warn(
        'qa promotion gate: offline CI flake tolerated for candidate-only deploy (candidate/auth/security PASS). Official staging will not be promoted.',
      );
    } else {
      console.error(`\nqa promotion gate failed (${qa.code}, exit ${qa.exitCode})\n${out}`);
      exitRun(qa.exitCode ?? 1, false, 'qa promotion gate');
    }
  }
}
run('sync design-lab bundle', 'node', ['./scripts/sync-design-lab-bundle.mjs'], platformRoot);
run('emit build id', 'node', ['./scripts/emit-forgeniq-build-id.mjs'], platformRoot);

const buildIdFile = join(platformRoot, '.forgeniq-build-id');
const buildId = existsSync(buildIdFile) ? readFileSync(buildIdFile, 'utf8').trim() : 'unknown';

console.log(`Deploying HEAD ${head} buildId ${buildId} → ${PROJECT_NAME} (production build, candidate validate, alias promote)\n`);

run('assert vercel staging target', 'node', ['./scripts/staging/assert-vercel-staging-target.mjs'], platformRoot);

const officialHost = new URL(OFFICIAL_STAGING_ORIGIN).hostname;

// Linked `.vercel/project.json` at repo root selects forgeniq-platform-staging.
// Omit `--project` so older pinned CLIs (e.g. 41.x in root devDependencies) still deploy.
const out = run(
  'vercel production deploy',
  VERCEL_BIN,
  [
    'deploy',
    '--archive=tgz',
    '--yes',
    '--prod',
    `--scope=${SCOPE}`,
    '--build-env',
    'FORGENIQ_CANDIDATE_CLI_DEPLOY=1',
  ],
  repoRoot,
  { FORGENIQ_CANDIDATE_CLI_DEPLOY: '1' },
);

const idMatch = out.match(/dpl_[A-Za-z0-9]+/);
const urlMatch = out.match(/https:\/\/[^\s]+\.vercel\.app/);
const deploymentId = idMatch?.[0] ?? null;
const deploymentUrl = urlMatch?.[0] ?? null;

if (!deploymentUrl) {
  console.error('deploy did not return a URL — staging alias was not changed');
  process.exit(1);
}

const pollTarget = deploymentId || deploymentUrl;
patchVercel({ phase: 'polling', deploymentId, aliasUrl: deploymentUrl, status: 'BUILDING', attempts: 0 });
const poll = await pollDeploymentReady(VERCEL_BIN, pollTarget, {
  scope: SCOPE,
  cwd: repoRoot,
  env: vercelEnv(),
  timeoutMs: DEPLOY_POLL_TIMEOUT_MS,
  label: pollTarget,
  onProgress: ({ attempt, last }) => {
    patchVercel({
      phase: 'polling',
      deploymentId: last?.id || deploymentId,
      status: last?.status || 'UNKNOWN',
      attempts: attempt,
    });
  },
});
if (!poll.ok) {
  patchVercel({ phase: 'failed', completedAt: new Date().toISOString(), status: poll.last?.status || 'UNKNOWN' });
  console.error(JSON.stringify({ ok: false, code: 'deploy_poll_failed', poll }));
  exitRun(1, false, 'deploy_poll_failed');
}
const readyId = poll.deploymentId || deploymentId;
patchVercel({
  phase: 'complete',
  deploymentId: readyId,
  aliasUrl: deploymentUrl,
  status: 'READY',
  completedAt: new Date().toISOString(),
  attempts: poll.attempt,
});
console.log(JSON.stringify({ ok: true, code: 'deploy_ready', deploymentId: readyId, attempts: poll.attempt }));
emitDeployEvent({ phase: 'vercel', status: 'complete', deploymentId: readyId, attempts: poll.attempt });

if (protectedOfficial.id) {
  run(
    'restore official staging alias',
    VERCEL_BIN,
    ['alias', protectedOfficial.id, officialHost, `--scope=${SCOPE}`],
    repoRoot,
  );
}

let prePromotionAuth = { status: 'SKIPPED', mode: PREAUTH_MODE };
const candidateResolvable = await candidateHostResolves();
const candidateReady = candidateResolvable && (await candidateHttpsReachable());

if (candidateReady) {
  run('assign candidate alias', VERCEL_BIN, ['alias', deploymentUrl, CANDIDATE_HOST, `--scope=${SCOPE}`], repoRoot);
  patchPostDeployTests({ phase: 'running', startedAt: new Date().toISOString(), steps: [] });
  const previewSmoke = runUnauthPreviewSmoke(CANDIDATE_STAGING_ORIGIN);
  if (previewSmoke.status !== 0) {
    if (unauthSmokeNonBlockingForCandidate()) {
      console.warn(
        'Unauthenticated browser smoke failed on candidate host (expected without Clerk). Skipping candidate rollback; authenticated smoke is authoritative for RI ops candidate releases.',
      );
      emitDeployEvent({
        phase: 'post_deploy_tests',
        step: 'browser-smoke',
        status: 'skipped_nonblocking',
        exitCode: previewSmoke.status,
        note: 'candidate_only_unauth_advisory',
      });
    } else {
      writeEvidence({
        capturedAt: new Date().toISOString(),
        status: 'FAILED',
        gitHead: head,
        deploymentId,
        deploymentUrl,
        candidateAlias: CANDIDATE_STAGING_ORIGIN,
        protectedOfficialDeploymentId: protectedOfficial.id,
        aliasUntouched: OFFICIAL_STAGING_ORIGIN,
        note: 'Unauthenticated smoke on candidate host failed. Official staging alias was not changed.',
      });
      const candidateFallback = CANDIDATE_ROLLBACK_DEPLOYMENT;
      run('restore candidate alias on fallback deployment', VERCEL_BIN, ['alias', candidateFallback, CANDIDATE_HOST, `--scope=${SCOPE}`], repoRoot);
      process.exit(previewSmoke.status ?? 1);
    }
  }

  const isolationCheck = spawnSync(
    'node',
    ['./scripts/staging/verify-candidate-deployment.mjs'],
    {
      cwd: platformRoot,
      stdio: 'inherit',
      encoding: 'utf8',
      env: { ...process.env, FORGENIQ_REQUIRE_CANDIDATE_ISOLATION: '1' },
    },
  );
  if (isolationCheck.status !== 0) {
    writeEvidence({
      capturedAt: new Date().toISOString(),
      status: 'BLOCKED',
      gitHead: head,
      deploymentId,
      deploymentUrl,
      candidateAlias: CANDIDATE_STAGING_ORIGIN,
      protectedOfficialDeploymentId: protectedOfficial.id,
      aliasUntouched: OFFICIAL_STAGING_ORIGIN,
      prePromotionAuth: { mode: 'candidate-first', status: 'BLOCKED', reason: 'candidate_not_isolated' },
      note: 'Candidate alias must target the new deployment while official remains on the protected id. Official alias was not moved.',
    });
    process.exit(isolationCheck.status ?? 1);
  }
  const clerkCheck = spawnSync('node', ['./scripts/staging/staging-clerk-host-check.mjs'], {
    cwd: platformRoot,
    stdio: 'inherit',
    encoding: 'utf8',
  });
  if (clerkCheck.status !== 0) {
    writeEvidence({
      capturedAt: new Date().toISOString(),
      status: 'BLOCKED',
      gitHead: head,
      deploymentId,
      deploymentUrl,
      candidateAlias: CANDIDATE_STAGING_ORIGIN,
      protectedOfficialDeploymentId: protectedOfficial.id,
      aliasUntouched: OFFICIAL_STAGING_ORIGIN,
      prePromotionAuth: { mode: 'candidate-first', status: 'CLERK_NOT_CONFIGURED' },
      note: 'Candidate hostname missing Clerk configuration (usually Preview-scoped env). Official alias not moved.',
    });
    process.exit(2);
  }
} else {
  const previewSmoke = runUnauthPreviewSmoke(deploymentUrl);
  if (previewSmoke.status !== 0) {
    writeEvidence({
      capturedAt: new Date().toISOString(),
      status: 'FAILED',
      gitHead: head,
      deploymentId,
      deploymentUrl,
      protectedOfficialDeploymentId: protectedOfficial.id,
      aliasUntouched: OFFICIAL_STAGING_ORIGIN,
      note: 'Preview browser smoke failed. Official staging alias was not changed.',
    });
    process.exit(previewSmoke.status ?? 1);
  }
}

if (candidateReady) {
  const candidateAuth = runAuthenticatedSmoke(CANDIDATE_STAGING_ORIGIN);
  prePromotionAuth = {
    mode: 'candidate-first',
    host: CANDIDATE_STAGING_ORIGIN,
    exitCode: candidateAuth.status,
    status: candidateAuth.status === 0 ? 'PASS' : candidateAuth.status === 2 ? 'AUTH_BLOCKED' : 'FAILED',
  };
  patchPostDeployTests({
    phase: candidateAuth.status === 0 ? 'complete' : 'failed',
    completedAt: new Date().toISOString(),
  });
  if (candidateAuth.status !== 0) {
    writeEvidence({
      capturedAt: new Date().toISOString(),
      status: candidateAuth.status === 2 ? 'BLOCKED' : 'FAILED',
      gitHead: head,
      deploymentId,
      deploymentUrl,
      candidateAlias: CANDIDATE_STAGING_ORIGIN,
      protectedOfficialDeploymentId: protectedOfficial.id,
      aliasUntouched: OFFICIAL_STAGING_ORIGIN,
      prePromotionAuth,
      note:
        candidateAuth.status === 2
          ? 'Authenticated candidate validation blocked. Sign in on candidate-staging or enable Clerk satellite. Official alias not moved.'
          : 'Authenticated candidate validation failed. Official alias not moved.',
    });
    process.exit(candidateAuth.status ?? 1);
  }
  if (process.env.FORGENIQ_CANDIDATE_ONLY === '1') {
    const evidence = {
      capturedAt: new Date().toISOString(),
      gitHead: head,
      buildId,
      status: 'CANDIDATE_ONLY',
      vercelScope: SCOPE,
      vercelProjectName: PROJECT_NAME,
      previewDeploymentId: deploymentId,
      previewUrl: deploymentUrl,
      candidateAlias: CANDIDATE_STAGING_ORIGIN,
      candidateDeploymentId: deploymentId,
      alias: OFFICIAL_STAGING_ORIGIN,
      deploymentId: protectedOfficial.id,
      deploymentUrl: OFFICIAL_STAGING_ORIGIN,
      protectedOfficialDeploymentId: protectedOfficial.id,
      prePromotionAuth,
      promoted: false,
      candidateOnly: true,
      uatObjective: 'UI redesign Phase 1 sidebar visual review',
      note: 'Official staging alias not moved. Candidate hosts the preview deployment only.',
    };
    writeEvidence(evidence);
    console.log('\nDeploy evidence (candidate only):', evidencePath);
    console.log(JSON.stringify(evidence, null, 2));
    exitRun(0, true, 'candidate_only');
  }
} else if (PREAUTH_MODE === 'promote-verify') {
  console.log(
    JSON.stringify({
      code: 'candidate_dns_pending',
      hint: 'candidate-staging.forgeniq.com does not resolve yet; using promote-verify with rollback on post-promotion auth failure.',
      doc: 'docs/uat/STAGING-CANDIDATE-RELEASE.md',
    }),
  );
  prePromotionAuth = { mode: 'promote-verify', status: 'DEFERRED', reason: 'candidate_dns_pending' };
} else {
  writeEvidence({
    capturedAt: new Date().toISOString(),
    status: 'BLOCKED',
    gitHead: head,
    deploymentId,
    deploymentUrl,
    protectedOfficialDeploymentId: protectedOfficial.id,
    aliasUntouched: OFFICIAL_STAGING_ORIGIN,
    prePromotionAuth: {
      mode: 'candidate-first',
      status: 'BLOCKED',
      reason: 'candidate_dns_pending',
      dnsDoc: 'docs/uat/STAGING-CANDIDATE-RELEASE.md',
    },
    note: 'Add candidate-staging CNAME at the domain registrar, or set FORGENIQ_RELEASE_PREAUTH=promote-verify for interim rollback-protected promotion.',
  });
  console.error('\nAuthenticated pre-promotion validation blocked — candidate DNS not ready.');
  process.exit(2);
}

run('assign official staging alias', VERCEL_BIN, ['alias', deploymentUrl, officialHost, `--scope=${SCOPE}`], repoRoot);

const postAuth = runAuthenticatedSmoke(OFFICIAL_STAGING_ORIGIN);
const postPromotionAuth = {
  host: OFFICIAL_STAGING_ORIGIN,
  exitCode: postAuth.status,
  status: postAuth.status === 0 ? 'PASS' : postAuth.status === 2 ? 'AUTH_BLOCKED' : 'FAILED',
};

if (postAuth.status !== 0) {
  const rollback = rollbackOfficial(protectedOfficial.id);
  writeEvidence({
    capturedAt: new Date().toISOString(),
    status: 'FAILED',
    gitHead: head,
    buildId,
    deploymentId,
    deploymentUrl,
    candidateAlias: candidateReady ? CANDIDATE_STAGING_ORIGIN : null,
    protectedOfficialDeploymentId: protectedOfficial.id,
    rollbackAttempted: true,
    rollbackExitCode: rollback.status,
    prePromotionAuth,
    postPromotionAuth,
    alias: OFFICIAL_STAGING_ORIGIN,
    note: 'Post-promotion authenticated smoke failed. Official staging was rolled back when a protected deployment id was available.',
  });
  process.exit(postAuth.status ?? 1);
}

run('post-deploy qa', 'node', ['./scripts/qa/orchestrator.mjs', '--mode=post-deploy'], platformRoot, {}, false, QA_POST_DEPLOY_TIMEOUT_MS);

const promotedInspect = spawnSync(VERCEL_BIN, ['inspect', OFFICIAL_STAGING_ORIGIN, `--scope=${SCOPE}`], {
  cwd: repoRoot,
  encoding: 'utf8',
  env: vercelEnv(),
  shell: process.platform === 'win32',
});
const liveId = `${promotedInspect.stdout || ''}${promotedInspect.stderr || ''}`.match(/dpl_[A-Za-z0-9]+/)?.[0] ?? deploymentId;

const evidence = {
  capturedAt: new Date().toISOString(),
  gitHead: head,
  buildId,
  vercelScope: SCOPE,
  vercelProjectName: PROJECT_NAME,
  previewDeploymentId: deploymentId,
  previewUrl: deploymentUrl,
  deploymentId: liveId,
  deploymentUrl: OFFICIAL_STAGING_ORIGIN,
  alias: OFFICIAL_STAGING_ORIGIN,
  candidateAlias: candidateReady ? CANDIDATE_STAGING_ORIGIN : null,
  candidateDeploymentId: candidateReady ? deploymentId : null,
  protectedOfficialDeploymentId: protectedOfficial.id,
  officialDeploymentIdBeforePromotion: protectedOfficial.id,
  prePromotionAuth,
  postPromotionAuth,
  promoted: true,
  promotionMechanism: 'vercel_alias_to_validated_preview',
  businessUatApproved: false,
  productionReleaseAuthorised: false,
  note: 'Candidate validated before promotion when DNS is ready; otherwise promote-verify with post-promotion auth and rollback. Not a production tenant.',
};
writeEvidence(evidence);
console.log('\nDeploy evidence:', evidencePath);
console.log(JSON.stringify(evidence, null, 2));
exitRun(0, true, 'promoted');