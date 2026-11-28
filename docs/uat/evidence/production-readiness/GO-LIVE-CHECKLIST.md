# Go-live checklist

Legend: MET (evidenced), NOT MET, BLOCKED (needs external action), PARTIAL. Nothing here is marked MET without evidence.

| # | Gate | Status | Evidence or exact requirement |
|---|---|---|---|
| 1 | Local gates (build, regressions, migrations, security checks) | MET | Promote gate **63/63** — 2026-11-28 (`docs/uat/qa/latest.json`); git baseline **`b711b7b`** |
| 2 | Staging deployed candidate-first and promoted | MET | Official **`dpl_7XdrJeB6vE1bkS4w2xh3KbhvQjTq`** · **`b711b7b`** · `staging-app.forgeniq.com` |
| 3 | Hosted A/B/C lifecycle and browser UAT | MET | Lifecycle + auth smoke; commercial harness (payment scenarios blocked without Stripe) |
| 4 | Maker-checker and SoD enforced | MET (hosted) | S1–S5; commercial admin SoD |
| 5 | Atomic approval and Stage 2 hand-off | MET | RPC; OPEN-007 resolved |
| 6 | Paid AI disabled; ledger unchanged | MET | `executionEnabled=false`; policy |
| 7 | Production untouched | MET | No change to `platform`, `brieftick`, `www.forgeniq.com` |
| 8 | Horizon scanning live on a schedule | **PARTIAL** | OPEN-001 residual: unattended `VERCEL_CRON` with `due>0` + success in one artefact |
| 9 | Regulatory accuracy reviewed by an expert | **BLOCKED** | OPEN-002 |
| 10 | Approved classification policy for each in-scope regulator | **BLOCKED** | OPEN-005 |
| 11 | Hosted cross-tenant isolation | **PARTIAL** | **43/43** negative paths vs Partner UAT (`OPEN-003-HOSTED-CROSS-TENANT`); **reverse direction NOT MET** |
| 12 | Notifications delivered and verified | **PARTIAL** | In-app verified; OPEN-006 external off |
| 13 | Live AI pipeline validated on staging | **BLOCKED** | Paid AI authorisation |
| 14 | Business UAT sign-off | **BLOCKED** | Named business owner |
| 15 | Data quality: DISCONNECTED obligations | **PARTIAL** | OPEN-004 — 8 legacy/partner DISCONNECTED preserved |
| 16 | Backup/restore and DR drill | **PARTIAL** | Supabase managed posture; **isolated restore NOT_RUN** (ENG-OPS-001) |
| 17 | Load, performance and CPU baseline | **PARTIAL** | Ops readiness 2026-11-28 PASS; sustained load optional |
| 18 | External penetration test | **BLOCKED** | Third-party engagement |
| 19 | Onboarding flow and commercial terms | **PARTIAL** | Staging commercial implemented; Stripe + payment lifecycle **ON HOLD** until pre-launch |
| 20 | Production deployment | **BLOCKED** | Explicit approval |
| 21 | Reports and exports, Ask RI browser verification | **PARTIAL** | `RI-REPORTS-OPEN-010` offline; Ask RI browser baseline; scheduling not verified |
| 22 | Open Medium defects | **PARTIAL** | OPEN-007 resolved; OPEN-009 monitor; OPEN-008 process |

---

## Mandatory pre-launch gates (explicit retention)

These remain **required before production promotion** regardless of RI programme progress:

1. **Reverse-direction hosted cross-tenant verification** — Partner UAT Clerk session must not read Organisation A data (symmetric proof with OPEN-003 negative paths).
2. **Authorised isolated database restoration exercise** — PITR/branch restore in non-production; smoke + RLS spot checks; **no restore over live staging or production**.
3. **Independent penetration testing** — third-party report on authorised staging scope.
4. **Stripe activation and full payment lifecycle UAT** — test catalogue on Vercel, webhook secret, checkout → entitlement sync, portal, super-admin reconciliation (currently **on hold**).

See `PLATFORM-SECURITY-INFRASTRUCTURE-COMPLETION-REPORT.md` and `RI-FINAL-REGULATORY-INTELLIGENCE-AND-ASK-RI-HANDOVER.md`.