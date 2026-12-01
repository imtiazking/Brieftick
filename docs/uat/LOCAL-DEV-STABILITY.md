# PERF-006 — Local development stability

## Confirmed contributors (evidence-backed)

| Symptom | Cause | Fix |
| --- | --- | --- |
| Port 3000 hung, ~2 GB Node | Dev server wedged with many open connections + heavy compile/load | Bounded cleanup + single dev lifecycle |
| Hundreds of `GET …/js/*.js` per RI load | Design Lab HTML used **unbundled** `app.js` (native ESM waterfall) | **PERF-001** bundle wired as default entry (`js/dist/app.js`) |
| Shell automation hung 11+ min | `Invoke-WebRequest` **without** `-TimeoutSec` | Always use `dev:health` or `scripts/local-dev/http.mjs` (5 s cap) |
| `GET /` → 500 during probes | `currentUser()` before Clerk middleware context on home | `auth()` guard in `loadShellAccountContext` |
| Broad dev recompilation / FS churn | Monorepo roots + bundle tree under watch | `next.config.ts` `watchOptions.ignored` for bundle, docs, upstream `design-lab/` |
| Clerk middleware noise on probes | Health checks hit `/` | Public JSON `GET /api/platform/health` |

High RAM alone was **not** treated as a leak: it correlated with **request fan-out** (many concurrent static route reads) and **stuck clients**, not unbounded in-process caches in Design Lab handlers.

## Permanent startup (recommended)

From `apps/platform`:

```bash
npm run dev
```

This runs `scripts/local-dev/dev-server.mjs`:

1. `sync-design-lab-bundle.mjs` (includes esbuild `js/dist/app.js` when missing).
2. Refuses duplicate responsive servers on port 3000.
3. Calls `cleanup-stale.mjs` only when health **times out**.
4. Starts `next dev --port 3000` and writes `.forgeniq-dev-server.lock`.

### After editing Design Lab source (`design-lab/regulatory-intelligence/`)

```bash
npm run sync:design-lab
```

### Health (≤ 5 s per probe)

```bash
npm run dev:health
```

### Recover unresponsive port 3000 only

```bash
npm run dev:cleanup
npm run dev
```

### Stable review (acceptance / manual sign-off)

**Prefer port 3001** for browser acceptance. Full procedure: [LOCAL-DEV-REVIEW-WORKFLOW.md](./LOCAL-DEV-REVIEW-WORKFLOW.md).

```bash
npm run dev:stable          # sync + build + start on 3001
npm run dev:health:review   # bounded probes on 3001
```

Stop review: Ctrl+C or `npm run dev:review:cleanup`.

## Safeguards

- HTTP client timeout: **5 seconds** (`scripts/local-dev/http.mjs`).
- No indefinite PowerShell / curl / IWR to localhost.
- One managed dev server (`FORGENIQ_DEV_MANAGED=1`); lock file records PID.
- Stability sampling: `npm run dev:stability` — **max 15 minutes**, 45 s interval, evidence under `docs/uat/evidence/perf-006-stability/`.
- Automatic cleanup is **bounded**: only **unresponsive** Node listeners on the dev port.

## Working URLs

- Presentation dashboard: `http://localhost:3000/design-lab/regulatory-intelligence/index.html?mode=presentation#/dashboard`
- Regulatory Calendar: `http://localhost:3000/design-lab/regulatory-intelligence/index.html?mode=presentation#/calendar`
- Health JSON: `http://localhost:3000/api/platform/health`