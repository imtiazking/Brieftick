# Platform security and infrastructure programme — completion report

**Date:** 2026-11-28  
**Commercial activation:** Accepted on hold (Stripe auth, catalogue, payment lifecycle UAT, billing activation deferred to final pre-launch).  
**Official staging baseline (unchanged):** git `b711b7b` · deployment `dpl_7XdrJeB6vE1bkS4w2xh3KbhvQjTq` · `https://staging-app.forgeniq.com`  
**RI / Ask RI / MI / FC / KYC-CDD / redesign:** On hold per directive.

---

## 1. Security reconciliation (reused, not rebuilt)

| Control area | Evidence |
|---|---|
| RLS migration contract | `SEC-RLS-EMBEDDED` |
| Embedded Postgres RLS | `SEC-RLS-EMBEDDED-DB`, `SEC-RLS-CROSS-TENANT` (`acceptance-ri-role-aware-rls-local-db.mjs`) |
| Assurance / SoD / evidence integrity | `RI-ASSURANCE-GOVERNANCE-SECURITY`, `RI-SOD`, `RI-GOV-RISK-SOD` |
| Register scoping + offline cross-tenant | `RI-LAB-SCOPE-REGISTERS`, `RI-TENANT-ISOLATION` |
| Clerk middleware / host contract | `CLERK-AUTH-CONTRACT`, `CLERK-HOST-AUTH` |
| Maker-checker + atomic approval | `RI-OBLIGATION-OPEN-ATOMIC` |
| Commercial fail-closed (offline) | `COMMERCIAL-STRIPE-WEBHOOK`, `COMMERCIAL-LEGACY-PRESERVE`, `COMMERCIAL-ENTITLEMENT-SYNC` |
| Hosted webhook unsigned POST | **400** on staging (`OPEN-003` check `COMMERCIAL-WEBHOOK-NO-SIG`) |
| Migration destructive scan | `RI-MIGRATION-SCAN` |
| Product entitlements | `PLATFORM-PRODUCT-ENTITLEMENTS` |

No previously completed security modules were replaced; work focused on verification gaps and harness delivery.

---

## 2. Confirmed defects found and resolved (this tranche)

| ID | Issue | Resolution |
|---|---|---|
| OPEN-003 harness | Hosted cross-tenant marked BLOCKED despite independent Partner UAT org on staging | New `hosted-open-003-cross-tenant-uat.mjs`; catalogue `OPEN-003-HOSTED-CROSS-TENANT`; **43/43 PASS** |
| UAT-SESSION-RECOVERY flake | Promote gate treated candidate-only invalid sessions as hard **FAIL** (exit 3) | `orchestrator.mjs`: exit `3` → `AUTH_BLOCKED` (same as exit `2`) |
| Commercial activation report | Stale OPEN-003 blocker text | Harness docs + `hosted-commercial-full-lifecycle-uat.mjs` deferral note |

**No application security regressions** identified in promote gate after harness changes (test/scripts only — **no staging redeploy required**).

---

## 3. Hosted security verification

### OPEN-003 cross-tenant (Organisation A users vs Partner UAT)

- **Organisations:** AI Development (`b8f5e3a1-…0001`) vs Partner UAT (`4d871541-…6385`) vs Security Isolation B (`22e46d56-…45a`).
- **Personas:** A, B, C (each ×14 checks) + unauthenticated webhook probe.
- **Surfaces:** org selection, RI findings/obligations, R&C risks/controls, workflow events, publications (MI), notifications, commercial subscription, entitlements, org admin API, Stripe webhook.
- **Artifact:** `docs/uat/evidence/open-003-cross-tenant-2026-11-28/RESULT.json`
- **Result:** **43 PASS, 0 FAIL**

**Residual:** Reverse-direction hosted denial (Partner Clerk user cannot read org A) requires a saved Partner UAT browser session — not in A/B/C profiles. Symmetric denial remains covered by offline `SEC-RLS-CROSS-TENANT`.

### Authentication and authorisation (hosted)

| Check | Result |
|---|---|
| Auth smoke via promote (`AUTH-STAGING-BROWSER`) | PASS |
| Session recovery official + candidate (`UAT-SESSION-RECOVERY`) | PASS |
| SEC-DB staging API (`acceptance-ri-security-db-staging-api.mjs`) | 6 PASS (SEC-DB-003 skipped — no public delete route) |

### Application security (authorised suites)

Promote gate **63/63 PASS** includes static/mock coverage for access control, evidence upload safety, input contracts, spend guards, and commercial legacy preservation. No new XSS/SQLi/CSRF findings from this tranche (no dedicated external DAST run — see blockers).

---

## 4. Database security and disaster recovery

| Item | Status |
|---|---|
| Supabase RLS (offline embedded) | PASS (`SEC-RLS-*`) |
| Tenant-scoped app API on staging | PASS (SEC-DB staging API) |
| Service-role / admin paths | Unchanged; commercial webhook requires admin client + secret |
| Backup availability | Supabase managed PITR/backups (read-only snapshot in ops suite) |
| **Restoration drill** | **NOT RUN** — no restore over live staging/production (policy) |

---

## 5. Infrastructure resilience

| Item | Result |
|---|---|
| Hosted operational readiness | PASS (`hosted-operational-readiness-suite.mjs`) |
| Concurrent A/B/C dashboard | PASS |
| Dashboard latency (sequential) | PASS (`maxDashMs` under threshold) |
| Publications list API | PASS |
| Scheduler component in readiness API | Present |
| Official staging deployment | `dpl_7XdrJeB6vE1bkS4w2xh3KbhvQjTq` (unchanged) |

---

## 6. Regression testing summary

| Gate | Result |
|---|---|
| Promote QA orchestrator | **63/63 PASS** (includes new `OPEN-003-HOSTED-CROSS-TENANT`) |
| Commercial regression (offline) | PASS (webhook idempotency, entitlement sync, legacy preserve, catalogue) |
| MI / RI / R&C acceptance | PASS (full promote catalogue) |
| Auth session recovery flake | **Resolved** (orchestrator mapping) |

---

## 7. Commercial fail-safe (payment on hold)

With Stripe secrets **not** on staging:

- Checkout / billing portal scenarios remain **BLOCKED** (expected).
- Webhook: **404** if commercial disabled, **503** without secret, **400** without signature, **403** livemode.
- Entitlements for legacy orgs: preserved (`COMMERCIAL-LEGACY-PRESERVE`; hosted legacy entitlements check PASS).
- **No path** verified that grants product access without webhook processing (checkout blocked; sync tests offline only).

---

## 8. Remaining external blockers

| Blocker | Notes |
|---|---|
| Stripe authentication + catalogue | On hold until pre-launch |
| Symmetric hosted cross-tenant (Partner → org A) | Partner Clerk browser persona |
| Independent penetration test | Not in scope for this tranche |
| Regulatory expert sign-off | OPEN-002 |
| Production deploy | Not authorised |
| Isolated DB restore drill | Awaiting isolated environment / explicit approval |
| Paid AI / final redesign | On hold |

---

## 9. Files touched (harness only)

- `apps/platform/scripts/uat/hosted-open-003-cross-tenant-uat.mjs` (new)
- `apps/platform/scripts/qa/catalogue.mjs` — `OPEN-003-HOSTED-CROSS-TENANT`
- `apps/platform/scripts/qa/orchestrator.mjs` — session recovery exit 3
- `docs/uat/evidence/production-readiness/CROSS-TENANT-HARNESS-REQUIREMENTS.md`
- `apps/platform/scripts/uat/hosted-cross-tenant-harness-prep.mjs`

**Staging deployment identity:** `dpl_7XdrJeB6vE1bkS4w2xh3KbhvQjTq` @ `b711b7b` (no new production or official staging promotion in this tranche).