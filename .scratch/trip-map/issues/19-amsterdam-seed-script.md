# 19: Amsterdam seed script

Status: resolved
Blocked by: 18
Spec: `.scratch/trip-map/spec.md`

**What to build:** the owner runs one Node script to create the Amsterdam Trip with Coffeeshop (green), Smoker-friendly bar (purple) and the 15 Places listed in the spec. Only Café Hill Street Blues gets a note ("Reconfirm smoking"). The script also merges the owner's email into the allowlist. Matches come from Places Text Search (New), restricted to Amsterdam, using a Places-only server key. Each row needs a y/n before writing.

- [x] Uses the Admin SDK (`firebase-admin` as a trip devDependency) through application-default credentials, never the Hermes service account
- [x] Requires `--start` and `--end` (`YYYY-MM-DD`); the Trip has `name: 'Amsterdam'`, `timeZone: 'Europe/Amsterdam'`, the owner as creator and only Member, and no saved view
- [x] Interest colours come from the colour module's `pickColour` (imported), with no hardcoded hex
- [x] A review table shows typed name, Google name, address and distance from the centre. Confirmed rows store Google position fields and the typed name; dropped rows are skipped
- [x] Targets the emulator by default; `--prod` prints project and database and asks to confirm
- [x] Stops if the owner already has a Trip named Amsterdam; merges into the allowlist without removing anyone
- [x] An emulator test checks the Trip, both Interests with their colours, the confirmed Places and the allowlist merge, and that a second run stops

## Comments

Built on branch `trip/19-seed`.

- **Script:** `trip/scripts/seed-amsterdam.mjs` (`npm run seed:amsterdam --prefix trip -- --start YYYY-MM-DD --end YYYY-MM-DD [--prod]`). It imports `pickColour` from `trip/src/interests/colour.ts` with plain Node 24. The owner is the constant `OWNER` (the dashboard owner's email). `seed(db, { start, end, search, ask, log })` is exported for the test. The duplicate check (`createdBy == OWNER`, `name == 'Amsterdam'`) runs before any Google call. All writes go in one batch, so a failure writes nothing. Places get the ticket 18 shape (`name`, `note` `''` or "Reconfirm smoking", `interestId`, `googlePlaceId`, `position`, `positionSource: 'google'`, `positionFetchedAt`, `addedBy`, `addedAt`). The allowlist uses `arrayUnion` with `merge`.
- **Matching:** Places Text Search (New), `pageSize: 1`, `locationRestriction` rectangle around Amsterdam, field mask `places.id,places.location,places.displayName,places.formattedAddress`. `displayName` and `formattedAddress` are Pro fields: the review table shows them once (15 calls) and nothing stores them. The queries come from the prototype. A row with no match is dropped without asking.
- **Key:** `PLACES_SERVER_KEY` in `~/.config/trip-map/maps.env` (runbook). The script stops with a message naming it when it's missing.
- **Test:** `npm run test:seed --prefix trip` (Firestore emulator, project `demo-trip-map`, fake matcher, stubbed y/n), wired into `scripts/check.sh --full`. The `--prod` path and the live Text Search call are not tested.
- **Ticket 26, live run:** create the Places-only key (API restriction: Places API (New); no application restriction, or this host's IP) and add `PLACES_SERVER_KEY=...` to `maps.env`. Run `gcloud auth application-default login` as the owner, with `GOOGLE_APPLICATION_CREDENTIALS` unset, because the script refuses when it's set. Create the prod `trip-map` database first. Optionally try it on the emulator first: start the emulators with `--project cron-dashboard-fb5680` and run without `--prod`. Then run with `--prod`, answer y to the project/database prompt, and review each row. The script hasn't been run against real Google or prod. If Firestore rejects the ADC user credentials, set a quota project with `gcloud auth application-default set-quota-project cron-dashboard-fb5680`.
