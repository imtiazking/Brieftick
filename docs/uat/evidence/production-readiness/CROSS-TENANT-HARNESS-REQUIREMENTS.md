# Hosted cross-tenant test harness requirements

**Status:** **PARTIAL** — negative hosted denial executed via `hosted-open-003-cross-tenant-uat.mjs`.

## Staging organisations (authorised)

| Org | UUID | UAT personas |
|---|---|---|
| FORGENIQ AI Development (A) | `b8f5e3a1-00ad-4000-8000-000000000001` | Users A, B, C |
| FORGENIQ Partner UAT (B) | `4d871541-e0d4-4581-828d-72073f763f85` | Independent Partner Clerk users only |
| FORGENIQ Security Isolation B | `22e46d56-1f6f-42c2-9424-b2e0a40df45a` | Dedicated owner (not A/B/C) |

## Executed (OPEN-003)

- Users A/B/C cannot select Partner UAT or Security Isolation B as active organisation.
- Users A/B/C cannot read Partner UAT RI/R&C fixtures by direct API id (findings, obligations, risks, controls, workflow events, notifications scope).
- Commercial subscription and entitlements remain org A–scoped.
- Stripe webhook rejects unsigned posts (fail-closed).

## Remaining (approval if symmetric hosted proof required)

| Item | Specification |
|---|---|
| Partner user session | Clerk browser profile for a Partner UAT `COMPLIANCE_MANAGER` to prove org A ids are denied in the reverse direction |
| User D/E aliases | Optional personas in `staging-user-sessions.mjs` after explicit security approval for new Clerk test accounts |

Symmetric RLS denial is already proven offline in `SEC-RLS-CROSS-TENANT` (`acceptance-ri-role-aware-rls-local-db.mjs`).