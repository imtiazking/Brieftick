# WDG-DEF-001–009 — Dashboard widget investigation (candidate `dpl_64JyuPkPiF7wLSwTVccKWeeG7wQ2`)

**Tenant probe:** User **C** · **https://candidate-staging.forgeniq.com**  
**Counts:** [`WIDGET-DATA-COUNTS.json`](WIDGET-DATA-COUNTS.json) (2026-12-02)  
**Prior acceptance gap:** Ops report cited **2** `GENUINE_DATA_GAP` widgets; **9** showed **“Data not available”** because connected widgets treated **empty registers** and **unmapped demo fields** as integration failures instead of **accurate zero states** or **consuming loaded governance arrays**.

**Local corrections:** `concept1-connected-widgets.js`, `concept1-carousel-data.js`, `concept1-row4-data.js`, `concept1-charts.js` (`renderConcept1ZeroState`). Bundle synced; **not deployed**.

---

## Summary table

| ID | Widget key | Classification | Root cause (short) |
|----|------------|----------------|-------------------|
| WDG-DEF-001 | `slide-material-changes` | **GENUINE_ZERO** | 0 operational changes; 0 high-materiality open |
| WDG-DEF-002 | `slide-policy-review-status` | **GENUINE_ZERO** + prior **FRONTEND** | 0 policies; UI used `scenarioFilter` not `cat.policies` |
| WDG-DEF-003 | `slide-obligation-control-coverage` | **EXISTING_API_DATA_NOT_CONSUMED** | UI expected `obligation.coverage`; backend uses `control.obligationIds` / `risk.obligationIds` |
| WDG-DEF-004 | `slide-evidence-coverage` | **FRONTEND_INTEGRATION_DEFECT** | 10 evidence rows in API; UI ignored `cat.evidence` |
| WDG-DEF-005 | `slide-assurance-results` | **GENUINE_ZERO** + **AGGREGATION_DEFECT** | 0 assurance reviews; UI showed “unavailable” not zero |
| WDG-DEF-006 | `slide-consultation-deadlines` | **GENUINE_ZERO** / **INCORRECT_FILTER_OR_SCOPE** | 0 of 373 pubs carry `consultation_deadline` in catalogue view |
| WDG-DEF-007 | `slide-obligation-trend` | **GENUINE_ZERO** | 0 operational obligations (14 verified in **triage**, not tenant-work) |
| WDG-DEF-008 | `panel-hotspots` | **EXISTING_API_DATA_NOT_CONSUMED** | 3 watchlist matches; legacy scorer ignored watchlist + material changes |
| WDG-DEF-009 | `panel-risk-matrix` | **GENUINE_DATA_GAP** + **AGGREGATION_DEFECT** | 3 risks with **severity labels only**; no numeric likelihood×impact on `LabRiskView` |

---

## Per-widget register

### WDG-DEF-001 — Material Regulatory Changes (`slide-material-changes`)

| # | Answer |
|---|--------|
| API / service | `GET /api/ri-lab/tenant-work` → `changes[]` via `mapChangeRowToLabWorkView` |
| DB fields | `regulatory_changes.materiality`, `status` |
| **Counts (User C)** | changes **0**; material open high **0** |
| Scope | `dataScope=operational` |
| Dashboard data | `getViewChanges()` → `cat.changes` |
| Missing | N/A — genuinely empty |
| Backend supports? | **Yes** |
| **Root cause** | Filter correct; UI used **unavailable** instead of **zero** |
| **Correction** | `renderConcept1ZeroState` + `materialOpenChanges()` |
| **Class** | **GENUINE_ZERO** |

### WDG-DEF-002 — Policy Review Status (`slide-policy-review-status`)

| # | Answer |
|---|--------|
| API | `GET /api/ri-lab/tenant-governance` → `policies[]` (`LabPolicyView.status`, `nextReviewDate`) |
| **Counts** | policies **0** |
| Dashboard bug | `buildCoverageCarouselSlides` used `scenarioFilter(st.policies)` when connected |
| **Root cause** | **FRONTEND_INTEGRATION_DEFECT** + **GENUINE_ZERO** |
| **Correction** | `cat.policies`, `policyStatusRows()`, zero state |
| **Class** | **FRONTEND_INTEGRATION_DEFECT**, **GENUINE_ZERO** |

### WDG-DEF-003 — Obligation-to-Control Coverage (`slide-obligation-control-coverage`)

| # | Answer |
|---|--------|
| API | `tenant-work` / `tenant-governance` — `controls.obligationIds`, `risks.obligationIds` (`lab-governance-view.ts`) |
| **Counts** | obligations **0**; controls **3**; `controlsWithObligationIds` **0** |
| UI expected | `obligation.coverage` / `evidenceIds` (demo seed only) |
| **Root cause** | **EXISTING_API_DATA_NOT_CONSUMED** — wrong field model |
| **Correction** | `obligationControlCoverageRows()` from link IDs |
| **Class** | **EXISTING_API_DATA_NOT_CONSUMED**, **GENUINE_ZERO** obligations |

### WDG-DEF-004 — Evidence Coverage (`slide-evidence-coverage`)

| # | Answer |
|---|--------|
| API | `GET /api/ri-lab/tenant-governance` → `evidence[]` |
| **Counts** | evidence **10** |
| Dashboard bug | Connected path never read `cat.evidence` |
| **Root cause** | **FRONTEND_INTEGRATION_DEFECT** |
| **Correction** | `evidenceCoverageRows(cat, obls)` |
| **Class** | **FRONTEND_INTEGRATION_DEFECT** (was falsely “unavailable”) |

### WDG-DEF-005 — Assurance Results (`slide-assurance-results`)

| # | Answer |
|---|--------|
| API | `tenant-governance` → `assuranceReviews[]` (`outcome`, `status`) |
| **Counts** | assurance reviews **0**; findings on dashboard summary available |
| **Root cause** | Empty array triggered **unavailable** copy |
| **Correction** | Zero state from `tenantGovernanceCounts`; load `cat.assuranceReviews` when >0 |
| **Class** | **GENUINE_ZERO**, **AGGREGATION_DEFECT** (wording) |

### WDG-DEF-006 — Consultation Deadlines (`slide-consultation-deadlines`)

| # | Answer |
|---|--------|
| API | Global catalogue `GET /api/ri-lab/publications` — `consultationDeadline`, `display.consultationDeadlineStructured` |
| Alternative | `GET /api/ri-lab/consultations` (tracker register) — not wired to this slide |
| **Counts** | publications in view **373**; with consultation deadline field **0** |
| **Root cause** | **GENUINE_ZERO** in catalogue fields; 6-month bucket hid “dated but out of window” |
| **Correction** | 12-month buckets + zero state explaining 0 dated pubs |
| **Class** | **GENUINE_ZERO**, **INCORRECT_FILTER_OR_SCOPE** (widget uses catalogue not consultations API) |

### WDG-DEF-007 — Obligation Trend (`slide-obligation-trend`)

| # | Answer |
|---|--------|
| API | `tenant-work` → `obligations[]` (`effective_date`, `due_date`) |
| **Counts** | operational obligations **0** (triage verified **14** — different register) |
| **Root cause** | **GENUINE_ZERO** + messaging conflated triage with operational register |
| **Correction** | Zero state + explicit copy |
| **Class** | **GENUINE_ZERO**, **INCORRECT_FILTER_OR_SCOPE** (user mental model) |

### WDG-DEF-008 — Regulatory Hotspots (`panel-hotspots`)

| # | Answer |
|---|--------|
| APIs | Publications catalogue; `tenant-work` changes; `GET /api/ri-lab/watchlists/matches` |
| **Counts** | watchlist matches **3**; material open changes **0** |
| **Root cause** | `attentionHotspots()` scored demo-only fields (`priority`, `triageStatus`); ignored watchlist |
| **Correction** | `connectedAttentionHotspots()` |
| **Class** | **EXISTING_API_DATA_NOT_CONSUMED** (should show watchlist-driven hotspots) |

### WDG-DEF-009 — Risk Heatmap (`panel-risk-matrix` / `slide-risk-heatmap`)

| # | Answer |
|---|--------|
| API | `LabRiskView` — `inherentRisk`, `residualRisk`; **no** `likelihood` / `impact` numerics |
| DB | `risks.inherent_risk`, `residual_risk` (text) |
| **Counts** | risks **3** |
| **Root cause** | 5×5 matrix requires numerics not in API; **GENUINE_DATA_GAP** for matrix |
| **Correction** | When `plotted===0` and risks>0: show **inherent risk distribution** bar chart (no invented numerics) |
| **Class** | **GENUINE_DATA_GAP** (matrix), **AGGREGATION_DEFECT** (prior messaging) |

---

## Reconciliation vs “2 genuine gaps” report

The **2** widgets previously classified as `GENUINE_DATA_GAP` (`slide-obligation-status`, `panel-grc` doughnut) remain valid for **series-level** gaps. The **9** screenshot widgets were largely:

- **5×** integration / aggregation (unavailable vs zero / wrong data source) — **fixed locally**
- **4×** genuine empty tenant or catalogue fields — **now accurate zero states**
- **1×** true matrix data gap (numeric ratings) — **alternate viz** from existing severity labels

---

## Verification

- Probe: `node apps/platform/scripts/eval/probe-dashboard-widget-counts.mjs`
- Local: `npm run sync:design-lab` (module graph 256 OK)
- **No** deploy, push, DB, or backend changes in this tranche

**Next hosted validation:** single candidate redeploy when authorised; expect **“0 records (accurate empty state)”** or real charts (evidence **10**, hotspots from watchlist **3**, risk severity bars **3**).