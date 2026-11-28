# Commercial platform — completion report

**Date:** 2026-11-28  
**Programme:** CP-0 through CP-4 (implementation baseline `COMMERCIAL-PLATFORM-PROGRAMME.md`)  
**Holds:** RI, Ask RI, FC, KYC/CDD unchanged; no final platform redesign; no live billing.

---

## 1. Reused (no duplicate engines)

| Area | Reuse |
|------|--------|
| Auth | Clerk sign-in / sign-up / middleware |
| Tenancy | `organisations`, `organisation_memberships`, RLS, active-org cookie |
| Entitlements | `organisations.product_entitlements`, `lib/platform/product-entitlements.ts`, `requireRiContext` |
| Admin staff | `platform_operators`, `requirePlatformOperator` |
| Notifications | `tenant_notifications` / `createTenantNotification` |
| Audit | `commercial_audit_events` (commercial-specific) + existing `workflow_events` for product |
| Deploy | `phase85h-deploy-staging-platform.mjs`, promote gate, candidate-first |

---

## 2. New functionality (implemented)

| Capability | Status | Notes |
|------------|--------|--------|
| DB commercial schema | **Deployed staging** | `20261128150000_commercial_platform` |
| Stripe test catalogue | **Implemented** | Env-mapped `STRIPE_TEST_PRICE_*` (no fixed prices) |
| Webhook route | **Implemented** | `/api/webhooks/stripe` — signature, livemode block, idempotency table |
| Entitlement sync | **Implemented** | Webhook-driven; `legacy_default` orgs preserved |
| Self-serve onboarding API + UI | **Implemented** | `/onboarding`, org provision via service role |
| Checkout + billing portal | **Implemented** | Test mode only; blocked without Stripe secrets |
| Org admin APIs | **Implemented** | Members, invitations, subscription visibility |
| Super Admin APIs | **Implemented** | Org list, reconciliation, entitlement override |
| Account UI | **Implemented** | `/account`, `/platform-admin` |
| Commercial UAT harness | **Implemented** | `hosted-commercial-lifecycle-uat.mjs` |

---

## 3. Migrations

| Migration | Staging |
|-----------|---------|
| `20261128120000_organisation_product_entitlements` | Applied (prior tranche) |
| `20261128150000_commercial_platform` | **Applied** 2026-11-28 |

Legacy staging orgs: `entitlement_source = legacy_default`, commercial rows backfilled as `complete` / `active`.

---

## 4. Stripe (test mode)

| Item | Result |
|------|--------|
| Live keys | **Rejected** (`stripe_live_key_forbidden`) |
| Checkout | **Code complete** — requires `STRIPE_SECRET_KEY` + test price env vars on Vercel |
| Webhooks | **Code complete** — requires `STRIPE_WEBHOOK_SECRET` |
| Hosted checkout UAT | **Blocked** until Stripe test products configured in Vercel (external config) |

---

## 5. Local / promote testing

| Gate | Result |
|------|--------|
| Promote gate | **62/62 PASS** (incl. `COMMERCIAL-*` suites) |
| TypeScript | **PASS** |
| Legacy entitlements | **PASS** (`COMMERCIAL-LEGACY-PRESERVE`) |
| Webhook idempotency | **PASS** (DB unique on `stripe_event_id`) |

---

## 6. Staging deployment

| Field | Value |
|-------|--------|
| Required env | `FORGENIQ_COMMERCIAL_ENABLED=1`, `STRIPE_SECRET_KEY` (test), `STRIPE_WEBHOOK_SECRET`, `STRIPE_TEST_PRICE_*` |
| Deploy | Run after commit; candidate-first + auth smoke |
| Official | **`dpl_FB177rHsKSUfTfRKqjAvspc17239`** @ **`d41abce`** → `staging-app.forgeniq.com` |
| Auth smoke | **19/19** ×2 (candidate + official) |

---

## 7. Hosted commercial UAT

| Scenario | Status |
|----------|--------|
| Legacy User A entitlements | Run `hosted-commercial-lifecycle-uat.mjs` after deploy + `FORGENIQ_COMMERCIAL_ENABLED=1` |
| Full checkout lifecycle | **Blocked** until Stripe test price IDs on staging |
| OPEN-003 cross-tenant | **Blocked** — second authorised org still required |

---

## 8. External blockers

- Stripe Dashboard: create **test** products/prices; map to env vars (business pricing approval not required for test labels).
- Vercel: enable commercial flag + Stripe secrets (no live mode).
- Second tenant for hosted cross-tenant proof (OPEN-003).

---

## 9. Production readiness (remaining)

- Business-approved pricing and live Stripe
- Hosted end-to-end checkout proof
- Regulatory expert / business UAT sign-off (unchanged)
- Pen-test / SOC narrative (unchanged)

---

## 10. Git

**`76f7f60`** — commercial platform implementation  
**`d41abce`** — build fix + staged official deploy