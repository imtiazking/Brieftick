# Candidate RI design release — consolidated package (2026-12-02)

**Status:** Prepared — **not pushed, not deployed** (awaiting explicit owner authorisation).  
**Target:** `forgeniq-platform-staging` → alias **`https://candidate-staging.forgeniq.com` only**  
**Official staging:** **unchanged** (`https://staging-app.forgeniq.com`)

## Release SHA range

| Reference | SHA / deployment |
| --- | --- |
| Last working **candidate** deploy (2026-12-01) | `1de8dc8` → `dpl_5wABVaTo5Ezo2LT5FxhEQM1KHaxK` |
| **Protected official** rollback (unchanged) | `dpl_42muYo7EF68TiggQYoX7CQFkd72E` @ `staging-app.forgeniq.com` |
| Design baseline tag | `ri-local-design-approved-2026-12-01` @ `5218a08` |
| Scenario baseline tag | `ri-scenario-ds029-approved-2026-12-01` @ `7834995` |
| **Release tip (local)** | See `git rev-parse HEAD` after integration commit |

### Commits on branch since last candidate (`1de8dc8` … release tip)

Approved RI design programme (Phases A–C, baselines, docs) — 12 commits on `feature/ri-classification-triage`, plus final integration commit (operational/presentation split + build guard).

Highlights: Liquid Glass DS migration, Phase C structural templates, Concept 1 dashboard/calendar, Widget Library, regulatory calendar page, sidebar/navigation, full-width registers (RI-DS-017–019), presentation Scenario (RI-DS-029 @ `7834995`), PERF-006 review workflow, Design Lab bundle sync + static routing.

## Included (scope)

- Approved design baseline `5218a08` and supplementary `7834995`.
- Dashboard, Widget Library, Liquid Glass, calendar, sidebar, navigation, register drawer, operational vs presentation (`connected-mode.js`).
- Platform integration: Design Lab bundle sync, `design-lab-static`, middleware unchanged for Clerk; hosted auth path only.
- Confirmed integration fix: `loadShellAccountContext` tolerates `next build` without Clerk request context.

## Explicitly excluded from this release package

| Category | Reason |
| --- | --- |
| Local Clerk restore / probe scripts (`restore-clerk-local.mjs`, `probe-*`, `check-clerk-env.mjs`) | Local-only; not required on Vercel |
| Uncommitted `load-local-env.mjs` chain / `next.config` Clerk merge / review-server Clerk exit | Local auth experiments — **not staged** |
| Uncommitted sign-in page local diagnostics | Hosted uses Vercel env; avoid localhost messaging in release |
| Staging SQL chunk tooling, MI modules, evidence/qa JSON churn | Unrelated to RI design tranche |
| Gitignored secrets (`.env.*`, `uat-agent.env`) | Never in commit |
| DB migrations | None authorised for this tranche |

## Hosted auth — env loader safety

- Vercel injects `CLERK_*` at runtime; **nothing in this release overwrites** existing `process.env` keys (`load-local-env.mjs` in repo HEAD only fills **missing** keys from local files; those files are absent on Vercel).
- **No Clerk Dashboard changes**, no credential rotation, no satellite toggle in this release.
- Authentication: **existing** `staging-app` / `candidate-staging` + `forgeniq@gmail.com` (and UAT personas) per `staging-release-hosts.mjs`.

## Pre-deployment checks (local, 2026-12-02)

| Gate | Result |
| --- | --- |
| `npm run sync:design-lab` | PASS (251 modules; 36-row regulator snapshot) |
| `npm run typecheck` | PASS |
| `npm run build` | PASS (`FORGENIQ build id` at release tip; existing lint warnings only) |
| `staging-clerk-host-check.mjs --contract-only` | PASS |
| `acceptance-phase-7b2-design-lab-migration.mjs` | PASS |
| Hosted Clerk HTML probe (`staging-clerk-host-check.mjs` network) | PASS both staging hosts `CLERK_READY` (prior session) |

**Not run (awaiting deploy authorisation):** `qa --mode=promote` full gate, `staging-design-lab-authenticated-smoke.mjs` on candidate, `phase85h` deploy.

**Prior hosted evidence (relevant):** `docs/uat/RI-LOCAL-DESIGN-ACCEPTANCE-REGISTER.md`, Phase C reports, `docs/uat/evidence/phase-c-corrections-2026-12-01/`, dashboard/calendar evidence under `docs/uat/evidence/`.

## Authorised deploy procedure (when you approve)

From `apps/platform` (no official promotion):

```bash
set FORCE_STAGING_DEPLOY=1
set FORGENIQ_CANDIDATE_ONLY=1
node scripts/staging/phase85h-deploy-staging-platform.mjs
```

Optional reuse if same `gitHead` already built: script may short-circuit via `tryReuseReadyCandidate`.

**Expected Vercel activity:**

1. One **production build** deployment on `forgeniq-platform-staging`.
2. Alias **candidate-staging.forgeniq.com** → new `dpl_*` preview id.
3. **`staging-app.forgeniq.com` stays on** `dpl_42muYo7EF68TiggQYoX7CQFkd72E` (protected).
4. Post-deploy: authenticated candidate validation in `phase85h` (hosted sign-in / UAT personas).
5. **No** customer production, **no** official promote, **no** new Clerk settings.

**Rollback (candidate):** re-alias candidate to previous `dpl_5wABVaTo5Ezo2LT5FxhEQM1KHaxK` or `vercel rollback` on failed candidate id; official rollback remains `dpl_42muYo7EF68TiggQYoX7CQFkd72E` if ever needed.

## Post-deploy verification (owner)

1. Sign in: `https://candidate-staging.forgeniq.com/sign-in` (existing account).
2. Open: `/design-lab/regulatory-intelligence/index.html#/dashboard` (operational — no `?mode=presentation`).
3. Confirm live KPIs, calendar, sidebar, registers, notifications; Scenario dropdown **only** under `?mode=presentation`.
4. Optional: `FORGENIQ_AUTH_BASE=https://candidate-staging.forgeniq.com node scripts/eval/staging-design-lab-authenticated-smoke.mjs`

## Outstanding blockers

| Blocker | Severity |
| --- | --- |
| **Push + deploy** | Awaiting your explicit authorisation |
| **13 commits** ahead of `origin/feature/ri-classification-triage` | Must push before Vercel can build this SHA |
| **Hosted operational UAT** | Not re-run on this exact SHA until after candidate deploy |
| **Phase C product gate** | Some items still owner-visual-review per prior logs (does not block candidate-only deploy) |

## Restrictions honoured

No MI, production, official staging promotion, Clerk changes, credential rotation, auth bypass, DB recreation, unauthorised migrations, paid AI, or additional features beyond approved design integration.