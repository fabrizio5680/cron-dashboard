# 16: Create, list, open and delete Trips, plus the no-access screen

Status: ready-for-agent
Blocked by: 15
Spec: `.scratch/trip-map/spec.md`

**What to build:** an allowlisted Member creates a Trip (name, start and end dates, time zone), sees it in their Trip list sorted by start date, and opens it on a real Google Map. The map uses the Map ID, Google POIs and the transit layer, fits the Places, or shows Europe when there are none. Any Member edits the Trip settings and can "Save this view". The creator deletes the Trip after typing its name. A signed-in person who isn't a Member, or who opens a missing Trip, sees the no-access screen.

- [ ] "New Trip" shows only when the caller can read the allowlist (`config/tripCreators`); creating writes `memberEmails == [caller]`, `createdBy`, `createdAt`
- [ ] The Trip list queries `memberEmails array-contains` and sorts by `startDate` in the client
- [ ] Trip settings edit name, dates and time zone; Save this view stores `mapCenter` and `mapZoom`, and reopening uses them
- [ ] Delete Trip is creator-only, requires typing the Trip name, deletes children in batches then the Trip doc, and is safe to rerun after a stop
- [ ] The no-access screen shows the signed-in email, Switch Google account and a link to the Trip list. It reads the same for a missing Trip and reveals nothing about the Trip
- [ ] A signed-out visitor to a Trip link signs in first, then lands on the Trip
- [ ] Rules tests: the allowlist `get` only for those on it, with no client writes; create allowed only when allowlisted and with exact fields; a non-Member denied; `createdBy` and `createdAt` immutable; delete creator-only
- [ ] e2e round-trips create, settings edit, Save this view and delete against the emulator
