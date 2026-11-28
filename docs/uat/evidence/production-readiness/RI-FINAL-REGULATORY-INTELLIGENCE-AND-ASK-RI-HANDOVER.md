# Final Regulatory Intelligence & advanced Ask RI — consolidated development handover

**Date:** 2026-11-28  
**Official staging:** `https://staging-app.forgeniq.com` · git **`b711b7b`** · deployment **`dpl_7XdrJeB6vE1bkS4w2xh3KbhvQjTq`**  
**Promote gate:** **63/63 PASS** (includes `OPEN-003-HOSTED-CROSS-TENANT`, commercial offline suites, full RI/R&C acceptance catalogue)  
**Programme posture:** **RI and advanced Ask RI are the next engineering focus** after security/commercial harness closure. **Market Intelligence** and **Risk & Controls** are **unchanged** (no new MI/R&C feature tranches). **Financial Crime** and **KYC/CDD** remain **deferred**. **Final platform redesign** not started.

**Hard stops (unchanged):** no paid AI execution · no Stripe auth / live billing · no production deploy · no destructive DB operations.

---

## 1. Completed capability — do not reopen

The following were delivered, gated, and evidenced in prior tranches. **Do not re-implement or “re-assess” as open engineering** unless a **new defect** is proven with failing acceptance.

| Area | Evidence / gate |
|---|---|
| Five-stage compliance lifecycle + standalone R&C lifecycle | `RI-COMPLIANCE-LIFECYCLE-E2E`, `RC-STANDALONE-LIFECYCLE-E2E`, hosted lifecycle UAT |
| Atomic obligation OPEN + Stage 2 | `RI-OBLIGATION-OPEN-ATOMIC`, OPEN-007 resolved |
| Assurance governance, SoD, evidence integrity | `RI-ASSURANCE-GOVERNANCE-SECURITY`, hosted assurance UAT |
| Register scoping + offline cross-tenant | `RI-LAB-SCOPE-REGISTERS`, `SEC-RLS-CROSS-TENANT` |
| Design Lab navigation, calendar rail, dark scrollbars, terminal UI | Tranche F reports, nav UAT screenshots |
| Watchlists + consultation tracker (RI-HS-003/004) | Implemented + hosted verification (2026-11-27 tranche; **do not strip nav**) |
| Regulatory calendar staging data (RI-CAL-005) | Staging test records + browser UAT |
| Citation schema consistency (RI-CITE-002 foundations) | `RI-REGULATORY-CITATION` in promote gate |
| PS26 publication grounding (RI-GROUND-PS26-001) | Remediation tranche + regression (re-validate only with **authorised** paid AI) |
| Ask RI deterministic pipeline + Stage C cap | `RI-ASK-RI-PIPELINE-STAGE-C` |
| Hosted Ask RI browser baseline | `hosted-ask-ri-browser-baseline.mjs` (Tranche F) |
| Horizon lineage (`regulatoryTrace`) | ENG-LINEAGE-001 |
| Commercial platform (staging, fail-closed) | `b711b7b` / activation report; payment **on hold** |
| Hosted negative cross-tenant (OPEN-003 partial) | `open-003-cross-tenant-2026-11-28/RESULT.json` **43/43** |

**Source narratives (read-only):** `EXECUTION-LOG.md`, `TRANCHE-F-COMPLETION-REPORT.md`, `ASK-RI-DEVELOPMENT-HANDOVER.md`, `PLATFORM-SECURITY-INFRASTRUCTURE-COMPLETION-REPORT.md`.

---

## 2. Genuinely outstanding — Regulatory Intelligence

Derived from `DEFECT-REGISTER.md`, `RI-OUTSTANDING-FIXES.md`, and execution evidence **only where status is still open**.

| Ref | Item | Severity | Next action (when RI programme resumes) |
|---|---|---|---|
| **OPEN-001** | Unattended `VERCEL_CRON` proof with `due>0` + successful batch in one artefact | Medium | Re-run capture with `STAGING_DATABASE_URL`; confirm post-eCFR nightly slot (not manual MOCI) |
| **OPEN-002** | Regulatory accuracy expert sign-off | High (external) | Sample review; no engineering substitute |
| **OPEN-003** (residual) | **Reverse-direction** hosted cross-tenant (Partner UAT user → org A) | High | Partner Clerk browser persona + extend `hosted-open-003-cross-tenant-uat.mjs` |
| **OPEN-004** | 8 DISCONNECTED obligations (7 legacy + 1 partner) | Medium (process) | Owner link/archive/waiver — no bulk synthetic backfill |
| **OPEN-005** | Classification policies beyond REG-FCA | Medium | Approval per regulator; material policy change |
| **OPEN-006** | External notification delivery | Medium | Enable only when product authorises (in-app verified) |
| **OPEN-009** | DEF-011 intermittent assurance workflow-event load UI | Medium | Monitor; fix only if reproduced with diagnostics |
| **OPEN-010** | Scheduled/board-pack reports | Low–Medium | Hosted export UAT when product scopes scheduling |
| **OPEN-012** | Effective hosted AI model secret unreadable from Vercel | Low | Confirm on first authorised live run |
| **Corpus G2** | ~62 catalogue rows still without snapshots (plateau exit 2) | Medium | Resume `tranche-g-corpus-backfill-loop.mjs` only when programme un-hold + no paid AI |
| **RI-CONN-CBUAE** | CBUAE connector absent | Medium | Implement or document commercial exclusion |
| **RI-CONN-OFAC** | OFAC disabled by policy | Low | Policy decision |
| **Live AI re-validation** | FCA-EVAL-002 / grounding at scale | High | Blocked until paid AI authorised; reuse existing prep (`fca-eval-002-prep/`) |

**Not outstanding (doc hygiene only):** `DOC-SYNC-*` rows in `RI-OUTSTANDING-FIXES.md` — update checklists, do not rework product.

---

## 3. Genuinely outstanding — advanced Ask RI

From `ASK-RI-GAP-ASSESSMENT.md`, `ASK-RI-DEVELOPMENT-BACKLOG.md`, and G2 corpus evidence.

| Ref | Gap | Status |
|---|---|---|
| **ASK-CORPUS-001** | Majority of catalogue still metadata-only for full-text Q&A | **OPEN** — bottleneck for “advanced” Ask RI |
| **ASK-P0-02** | Expand hosted golden-question browser harness beyond baseline | **PARTIAL** — baseline exists; breadth + regression cadence open |
| **ASK-RETRIEVAL-EVAL** | Deterministic v2.1 suite mostly abstains until index catches up | **EXPECTED** — rerun after corpus milestones, not before |
| **ASK-LLM-001** | Live Anthropic path (`executionEnabled`) | **BLOCKED** — policy |
| **ASK-EMBED-001** | Embeddings / semantic retrieval at scale | **NOT STARTED** — design in `eval/ask-ri-v2-*`; defer until corpus + policy |
| **ASK-PDF-005** | PDF-grounded UC acceptance without admin creds in CI sweep | **BLOCKED** in agent env — run locally with approved secrets |

**Horizon pipeline (unchanged priority):** `Source → ingest → publication → **snapshot** → extraction → evidence pack → Ask RI`.

---

## 4. Mandatory pre-launch checklist (retained)

These items stay **explicit gates** before production; they are **not** part of the next RI development sprint unless un-hold is authorised.

| Gate | Status | Owner |
|---|---|---|
| Reverse-direction hosted cross-tenant verification | **NOT MET** | Security + Partner UAT Clerk session |
| Authorised isolated database restoration exercise | **NOT RUN** (ENG-OPS-001) | Infra + Supabase approval |
| Independent penetration testing | **NOT MET** | Third party procurement |
| Stripe activation + full payment lifecycle UAT | **ON HOLD** | Pre-launch commercial |

Authoritative checklist: `GO-LIVE-CHECKLIST.md` (updated 2026-11-28).

---

## 5. Recommended programme order (when RI / Ask RI un-hold)

1. **Corpus snapshot backfill** to agreed milestone (deterministic only; hosted tick).  
2. **Ask RI retrieval eval** rerun against expanded index (`tranche-g-ask-ri-retrieval-eval.mjs`).  
3. **Hosted Ask RI** golden questions + citation spot-checks (no live LLM).  
4. **OPEN-001** scheduler unattended closure.  
5. **Classification / connector** scope decisions (OPEN-005, RI-CONN-*).  
6. **Live AI** only after OPEN-002 path + explicit spend authorisation (reuse FCA-EVAL-002 prep).

---

## 6. Key paths

| Purpose | Location |
|---|---|
| QA catalogue / promote | `apps/platform/scripts/qa/catalogue.mjs`, `orchestrator.mjs --mode=promote` |
| Hosted UAT personas | `apps/platform/scripts/uat/staging-user-sessions.mjs` |
| Ask RI service | `apps/platform/lib/ri/services/ask-ri.ts`, `app/api/ri-lab/ask-ri/route.ts` |
| Corpus backfill | `apps/platform/scripts/uat/tranche-g-corpus-backfill-loop.mjs` |
| Defects | `docs/uat/evidence/production-readiness/DEFECT-REGISTER.md` |

---

## 7. Acceptance bar for resuming work

- Do **not** lower promote gate below **63/63** on `b711b7b` class baseline without recording new catalogue rows.  
- Each RI tranche: local promote pass → optional candidate deploy → defined UAT objective → one consolidated report.  
- No new general security remediation programme unless a **regression** is filed with failing gate ID.