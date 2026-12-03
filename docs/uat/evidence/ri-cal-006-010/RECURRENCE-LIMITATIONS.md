# Manual calendar recurrence — supported behaviour

| Scenario | Supported | Notes |
|----------|-----------|--------|
| Weekly | Yes | `addDays(+7n)` from anchor date |
| Monthly | Yes | Month-end clamp (e.g. 31 Jan → 28/29 Feb) |
| Yearly | Yes | Leap day: 29 Feb → non-leap year not auto-generated (anchor day preserved) |
| Until date | Yes | Stops when cursor ≥ `until` |
| Count limit | Yes | Max 366 expansions per series |
| Single-occurrence edit | **No** | Edits apply to **entire series** (stored row) |
| Delete one occurrence | **No** | Delete removes **entire series** (soft delete) |
| Exception dates | **No** | Not in v1 |
| DST / BST | Partial | Dates are **date-only**; timezone affects **reminder “today”** via `Europe/London` default |
| Hourly reminders | Partial | Offsets &lt; 1440 min need sub-daily cron (not enabled); day-granularity cron documented |