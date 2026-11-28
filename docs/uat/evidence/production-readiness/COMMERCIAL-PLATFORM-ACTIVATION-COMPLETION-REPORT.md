# Commercial platform activation — completion report

**Accepted baseline:** implementation report @ `d41abce` / `dpl_FB177rHsKSUfTfRKqjAvspc17239`  
**Date:** 2026-11-28  
**Scope:** Activation and verification only (no commercial feature rebuild).

---

## 1. Configuration completed

| Item | Status |
|------|--------|
| `FORGENIQ_COMMERCIAL_ENABLED=1` | **Set** on Vercel `forgeniq-platform-staging` (Production target) via authorised CLI |
| Stripe test products/prices | **Not created** — Stripe MCP authentication **declined**; no `STRIPE_SECRET_KEY` on staging |
| `STRIPE_TEST_PRICE_*` | **Absent** on Vercel (8 keys required per catalogue) |
| `STRIPE_WEBHOOK_SECRET` | **Absent** |
| Idempotent provision script | **Added** `apps/platform/scripts/staging/provision-stripe-test-catalogue.mjs` (run after test key available) |
| Staging migration commercial schema | **Already applied** (`20261128150000_commercial_platform`) |

---

## 2. Stripe test products and subscriptions

| Capability | Result |
|------------|--------|
| Test products MI / RI / R&C | **Blocked** — connect Stripe MCP or add `STRIPE_SECRET_KEY` (sk_test) to staging |
| Test subscription prices | **Blocked** (same) |
| Webhook endpoint registration | **Blocked** (script will target `https://staging-app.forgeniq.com/api/webhooks/stripe`) |
| Billing portal | **Blocked** (Stripe customer required) |
| Live mode | **Not used** — code rejects `sk_live_*` |

---

## 3. Hosted payment lifecycle results

Evidence: `docs/uat/evidence/commercial-activation-2026-11-28/RESULT.json`

| Scenario | Result |
|----------|--------|
| Commercial APIs enabled | **PASS** |
| Plans API | **PASS** (empty catalogue until prices configured) |
| Legacy User A entitlements (MI+RI+R&C) | **PASS** |
| Subscription read API | **PASS** |
| Org admin SoD (User A not admin) | **PASS** (403) |
| Billing portal (no customer) | **PASS** (expected 400) |
| Super Admin (User A = operator) | **PASS_OPERATOR** |
| Team invite SoD | **PASS** (403 for non-admin) |
| RI session regression | **PASS** |
| Test checkout → webhook → entitlements | **BLOCKED** — Stripe staging credentials |
| Upgrade / downgrade / cancel | **BLOCKED** |
| Webhook duplicate/out-of-order hosted | **BLOCKED** |

Harness: `hosted-commercial-full-lifecycle-uat.mjs` + `hosted-commercial-lifecycle-uat.mjs`

---

## 4. Entitlement verification

- Legacy staging orgs: **unchanged** (`entitlement_source=legacy_default`).
- Hosted User A: **3 products** entitled via existing column.
- Subscription-driven sync: **not exercised** on hosted path (no checkout).

---

## 5. Customer administration

- API enforcement: non-admin **cannot** access admin org routes or create invitations (**verified hosted**).
- Full admin UI flows: **deferred** until OWNER test user or net-new onboarding org.

---

## 6. Super Admin verification

- User A (platform operator): reconciliation API **PASS**.
- Non-operators: **403/401** (offline contract unchanged).

---

## 7. Security verification

| Area | Result |
|------|--------|
| OPEN-003 hosted cross-tenant | **BLOCKED** — no second authorised organisation |
| Offline tenant isolation | **PASS** (promote gate `SEC-RLS-CROSS-TENANT`) |
| Commercial admin SoD | **PASS** (hosted) |
| Live billing / production | **Not enabled** |

---

## 8. Confirmed defects

None new for activation scope. Prior **ORG-ADMIN-API** harness false-negative fixed (403 = expected for User A).

---

## 9. Remaining external blockers

1. **Stripe MCP** or manual **sk_test** key + 8 price IDs on Vercel (+ webhook secret).
2. Run `provision-stripe-test-catalogue.mjs` once, push price IDs to Vercel (values not logged in reports).
3. Re-run full hosted UAT including checkout lifecycle.
4. **OPEN-003** — provision org B / users D–E for hosted cross-tenant proof.

---

## 10. Deployment and Git

| Item | Value |
|------|--------|
| Implementation Git (accepted) | `d41abce` |
| Activation Git | **`0333764`** (UAT harness + Stripe provision script + this report) |
| Official deployment (post-activation redeploy) | **`dpl_7XdrJeB6vE1bkS4w2xh3KbhvQjTq`** @ `b711b7b` → `staging-app.forgeniq.com` |
| Prior official | `dpl_FB177rHsKSUfTfRKqjAvspc17239` |
| Auth smoke (redeploy) | **19/19** ×2 |

---

## 11. Programme holds

RI, Ask RI, MI development, FC, KYC/CDD, and final platform redesign remain **on hold** per directive.