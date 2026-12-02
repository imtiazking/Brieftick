# Calendar reminder scheduler (approval required)

**Implemented locally:** `GET|POST /api/internal/ri-calendar/reminder-tick`  
**Auth:** `Authorization: Bearer ${CRON_SECRET}` (same pattern as ingestion scheduler)  
**Clerk:** Bypass via `middleware.ts` hosted scheduler matcher.

**Removed:** GET `/api/ri-lab/calendar` side-effect reminder processing.

### Proposed Vercel cron (not deployed)

```json
{ "path": "/api/internal/ri-calendar/reminder-tick", "schedule": "0 7 * * *" }
```

(07:00 UTC daily — adjust to 08:00 Europe/London after BST review.)

### Local test (after migration + CRON_SECRET in `.env.local`)

```bash
cd apps/platform
node ./scripts/local-dev/calendar-reminder-tick.mjs
```

### Monitoring

Response JSON: `{ organisations, eventsScanned, notificationsSent, todaySamples }` — log in Vercel cron execution.

No paid services added.