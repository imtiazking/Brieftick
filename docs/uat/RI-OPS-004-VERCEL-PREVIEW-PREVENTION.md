# RI-OPS-004 — Single build on candidate CLI deploy

## Problem

A push to the linked Git branch can start a **second** Vercel Preview deployment while `phase85h-deploy-staging-platform.mjs` already creates the **intended** candidate CLI deployment.

## Local procedure (no remote change until approved)

### Authorised candidate deploy

1. From `apps/platform`, run the existing script only:
   `node scripts/staging/phase85h-deploy-staging-platform.mjs`
2. Immediately before `vercel deploy`, the deploy script should set `FORGENIQ_CANDIDATE_CLI_DEPLOY=1` in the child process environment so an optional Ignored Build Step does not block the CLI build.

### Optional Ignored Build Step (requires Vercel project approval)

1. Add to `apps/platform/vercel.json` (not committed until user approves remote behaviour):

```json
"ignoreCommand": "node scripts/staging/vercel-ignore-git-deploy.mjs"
```

2. Default behaviour with helper script:
   - Git-triggered **preview** builds on linked refs → **skipped** (exit 0) unless `FORGENIQ_ALLOW_GIT_PREVIEW=1`.
   - CLI deploy with `FORGENIQ_CANDIDATE_CLI_DEPLOY=1` → **always builds** (exit 1).

### Alternatives (dashboard — approval required)

- Temporarily disable **Automatic Deployments** for Preview on `forgeniq-platform-staging`.
- Use `[skip ci]` in commit messages only when team policy allows (does not affect all hook types).

## Verification

After enabling `ignoreCommand` on staging project:

1. Push a commit → expect **no** new Preview (or skipped build in Vercel UI).
2. Run phase85h candidate CLI deploy → expect **exactly one** new deployment.

## Current workspace state

- Helper script: `apps/platform/scripts/staging/vercel-ignore-git-deploy.mjs`
- `vercel.json` **unchanged** (no remote Ignored Build Step without approval).
- phase85h must export `FORGENIQ_CANDIDATE_CLI_DEPLOY=1` for CLI subprocess (see script patch in repo).

## Approval needed

- User / release owner approval before adding `ignoreCommand` to the Vercel project or committing it to `vercel.json` for the staging project.