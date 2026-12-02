#!/usr/bin/env node
/**
 * RI-OPS-004 — optional Ignored Build Step helper (local; enable in vercel.json only after approval).
 *
 * Exit 0 = skip Vercel build (git-triggered).
 * Exit 1 = proceed with build.
 *
 * Env:
 * - FORGENIQ_ALLOW_GIT_PREVIEW=1 → allow git-triggered preview builds (default for CI if unset on feature work).
 * - FORGENIQ_CANDIDATE_CLI_DEPLOY=1 → set by phase85h immediately before `vercel deploy` so CLI builds always run.
 */
const allowGit = process.env.FORGENIQ_ALLOW_GIT_PREVIEW === '1';
const cliDeploy = process.env.FORGENIQ_CANDIDATE_CLI_DEPLOY === '1';

if (cliDeploy) {
  process.exit(1);
}

const isVercel = Boolean(process.env.VERCEL);
const gitSha = process.env.VERCEL_GIT_COMMIT_SHA || '';
const gitRef = process.env.VERCEL_GIT_COMMIT_REF || '';

if (!isVercel) {
  process.exit(1);
}

if (allowGit) {
  process.exit(1);
}

if (gitSha) {
  console.log(
    `[forgeniq] RI-OPS-004: skipping Git webhook build for ${gitRef || 'ref'} @ ${gitSha.slice(0, 7)}. ` +
      'Authorised CLI deploy sets FORGENIQ_CANDIDATE_CLI_DEPLOY=1 at build time.',
  );
  process.exit(0);
}

process.exit(1);