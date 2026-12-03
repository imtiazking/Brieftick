# Calendar manual form save / lifecycle — root cause (local)

**Verified:** 2026-12-03 (presentation mode, port 3001)  
**Harness:** `apps/platform/scripts/eval/calendar-manual-form-lifecycle-local.mjs` → **PASS** (6 journeys)  
**Evidence:** `calendar-form-lifecycle-local/RESULT.json`

## Symptoms

- Add Note / Event / Reminder appeared to save in-session but Edit/Delete failed after refresh; Save buttons did not submit forms.

## Root causes

1. **Save button never submitted** — `tplBtn('Save', { attrs: 'type="submit"' })` emitted a duplicate `type` attribute; the browser kept `type="button"`. Fixed by `tplBtn(..., { type: 'submit' })` (already in tranche; guarded by `concept1-calendar-hydration-bootstrap-regression.mjs`).

2. **Demo session rows lost `id` on create** — note/reminder handlers called `saveDemoManualEvent(mode, event, { ...payload, id: event?.manualEventId })`, spreading `id: undefined` over the generated `demo-${Date.now()}` id. Edit buttons rendered with empty `data-manual-id`.

3. **Duplicate embedded demo manuals** — hydration appended `getDemoManualCalendarEvents()` onto JSON that already contained `CAL-M-DEMO-*` rows, producing duplicate rows and stale ids. Fixed with `mergeSessionDemoManualEvents()` and `manualEventIdFromCalendarId()` in enrichment.

4. **Edit click swallowed** — dashboard calendar used a capture-phase click handler; manual Edit/Delete now bind in capture phase with `resolveManualEventById()` fallback to session demo rows.

## Policy

- No candidate/staging deploy until user authorises; P0 hydration regression remains green.