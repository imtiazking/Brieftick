# Visual acceptance — Presentation mode (port 3001)

**Server:** `npm run dev:stable` from `apps/platform`  
**URL:** http://127.0.0.1:3001/design-lab/regulatory-intelligence#/calendar  

**Mode:** Presentation (not connected) — banner *Demonstration data · not operational*.  
Manual events labelled **[Demo]** and stored in `sessionStorage` only.

### Review checklist

- [ ] **Add event** toolbar button  
- [ ] Select date → **Create event** modal  
- [ ] **Edit event** / **Delete** on manual rows (demo)  
- [ ] Derived scenario events show **Auto** badge (no edit)  
- [ ] Manual rows show **Manual** badge  
- [ ] Month / year / list views unchanged  
- [ ] DS-002 window/jurisdiction/regulator selects  
- [ ] Day popover + detail panel  

Operational connected mode (same build, signed-in tenant): use port 3001 after Clerk session; manual CRUD requires local migration + `RI_LAB_CONNECTED_WRITES_ENABLED=true`.