# Local development vs stable review (PERF-006)

Two **separate** local runtimes serve the same Design Lab RI surface. Do not run both during heavy builds or long browser acceptance unless necessary.

| Role | Command | Port | Lock file |
| --- | --- | --- | --- |
| **Development** | `npm run dev` from `apps/platform` | 3000 | `.forgeniq-dev-server.lock` |
| **Stable review** | `npm run dev:stable` | 3001 | `.forgeniq-review-server.lock` |

Both use the real Next.js app (APIs, Clerk, tenant adapters, presentation mode). The review path is **`next build` + `next start`**, not a static mock.

## 1. Implementing Design Lab changes

1. Edit sources under `design-lab/regulatory-intelligence/` (CSS, JS, HTML).
2. Optionally iterate on **port 3000** (`npm run dev`) for fast feedback.
3. Sync the served bundle:

   ```bash
   cd apps/platform
   npm run sync:design-lab
   ```

4. Skip redundant sync on every dev restart when the bundle is already current:

   ```bash
   set FORGENIQ_DEV_SKIP_SYNC=1
   npm run dev
   ```

## 2. Updating the stable review build

When acceptance or manual review should reflect compiled UI changes:

```bash
cd apps/platform
npm run dev:review:cleanup    # only if 3001 is wedged
npm run dev:stable            # sync + build + start on 3001
```

By default `dev:stable` **stops an unresponsive dev listener on 3000** before build (`FORGENIQ_REVIEW_STOP_DEV=0` to keep 3000 running).

Force a full rebuild while 3001 is already healthy:

```bash
set FORGENIQ_REVIEW_FORCE=1
npm run dev:stable
```

## 3. Health checks (≤ 5 s per probe)

```bash
npm run dev:health          # port 3000
npm run dev:health:review   # port 3001
```

## 4. Stopping environments

- **Dev:** Ctrl+C in the `npm run dev` terminal, or `npm run dev:cleanup` if the port is wedged.
- **Review:** Ctrl+C in the `npm run dev:stable` terminal, or `npm run dev:review:cleanup`.

Only **unresponsive** Node listeners on the target port are killed (see `cleanup-stale.mjs`).

## 5. Browser acceptance

- Prefer **port 3001** for route walks, screenshots, and customise/calendar checks.
- Use **bounded** navigation (`domcontentloaded`, ≤ 15 s page timeout). **Do not** use `networkidle` against localhost.
- Close automation tabs when finished.
- Load HTML with a fresh query when verifying CSS/JS stamps, e.g. `?mode=presentation&v=ri-review`.

## 6. Cache behaviour

- HTML stamps `?v=` on CSS (content hash) and bundled `js/dist/app.js` (content hash + build id).
- Review runtime does not recompile on navigation; refresh the browser after rebuilding.

## Working review URLs (port 3001)

- Dashboard: `http://localhost:3001/design-lab/regulatory-intelligence/index.html?mode=presentation&v=ri-review#/dashboard`
- Calendar: `http://localhost:3001/design-lab/regulatory-intelligence/index.html?mode=presentation&v=ri-review#/calendar`
- Health: `http://127.0.0.1:3001/api/platform/health`