# Commercial platform programme

**Started:** 2026-11-28 (after R&C staging promote @ `28bce41` / `dpl_4jW3Rsq8SWJYt1YjLcrNZVgp3K8C`)  
**Concurrent holds:** Regulatory Intelligence, Ask RI, Financial Crime, KYC/CDD — **no new work** in those workstreams.

---

## Objective

Deliver shared customer platform capabilities: Clerk auth (existing), organisation provisioning, **Stripe subscriptions (test mode only on staging)**, entitlement mapping to `organisations.product_entitlements`, and operator-facing admin — **without** production billing, paid AI metering, or product redesign.

---

## Tranches (indicative)

| Tranche | Scope | Exit criteria |
|---------|--------|----------------|
| **CP-0** | Programme docs, SKU ↔ product matrix, webhook contract, feature flags | This document + updated sketch; no live charges |
| **CP-1** | Stripe test products/prices; webhook route (idempotent); map price → `product_entitlements` | Staging org toggled via test checkout; acceptance harness offline |
| **CP-2** | Self-serve signup funnel (Clerk org create → default entitlements → plan picker) | Hosted smoke one net-new test org |
| **CP-3** | Admin: members, plan status, read-only usage | Operator API + minimal UI shell |
| **CP-4** | Second hosted tenant (feeds **OPEN-003**) | Cross-tenant harness unblocked |

---

## Reuse

- `lib/platform/product-entitlements.ts`, `GET /api/platform/entitlements`
- Clerk org + `staging-user-sessions.mjs`
- RLS Postgres `organisations.product_entitlements` (migration `20261128120000`)

---

## Constraints

- No production deploy; no customer live billing (`OPEN-011` remains until explicit approval).
- No paid AI execution beyond existing policy caps.
- No FC/KYC product build in this programme.

---

## Next action (CP-0 → CP-1)

Author Stripe **test** catalogue (MI / RI / R&C bundles), draft webhook handler spec, and offline acceptance `PLATFORM-STRIPE-ENTITLEMENT-SYNC` — **local/staging test keys only**.