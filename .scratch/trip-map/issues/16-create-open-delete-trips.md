# 16: Create, list, open and delete Trips, plus the no-access screen

Status: resolved
Blocked by: 15
Spec: `.scratch/trip-map/spec.md`

**What to build:** an allowlisted Member creates a Trip (name, start and end dates, time zone), sees it in their Trip list sorted by start date, and opens it on a real Google Map. The map uses the Map ID, Google POIs and the transit layer, fits the Places, or shows Europe when there are none. Any Member edits the Trip settings and can "Save this view". The creator deletes the Trip after typing its name. A signed-in person who isn't a Member, or who opens a missing Trip, sees the no-access screen.

- [x] "New Trip" shows only when the caller can read the allowlist (`config/tripCreators`); creating writes `memberEmails == [caller]`, `createdBy`, `createdAt`
- [x] The Trip list queries `memberEmails array-contains` and sorts by `startDate` in the client
- [x] Trip settings edit name, dates and time zone; Save this view stores `mapCenter` and `mapZoom`, and reopening uses them
- [x] Delete Trip is creator-only, requires typing the Trip name, deletes children in batches then the Trip doc, and is safe to rerun after a stop
- [x] The no-access screen shows the signed-in email, Switch Google account and a link to the Trip list. It reads the same for a missing Trip and reveals nothing about the Trip
- [x] A signed-out visitor to a Trip link signs in first, then lands on the Trip
- [x] Rules tests: the allowlist `get` only for those on it, with no client writes; create allowed only when allowlisted and with exact fields; a non-Member denied; `createdBy` and `createdAt` immutable; delete creator-only
- [x] e2e round-trips create, settings edit, Save this view and delete against the emulator

## Comments

Built on branch `trip/16-trips`.

- **Routes:** no router. `trip/src/App.tsx` reads `location.pathname`: `/` is the Trip list, `/trips/<id>` is `TripView` (`trip/src/TripView.tsx`). Links are plain `<a href>` full page loads; Auth persists across them. The sign-in gate keeps the URL, so a Trip link lands on the Trip after sign-in. `TripView` is keyed by email, so Switch Google account re-subscribes.
- **No-access:** `TripView` shows it when the Trip listener errors or the doc is missing. The rules deny a missing Trip like a non-Member one (no `resource`), so both look the same.
- **Map:** `trip/src/TripMap.tsx` exports `TripMap` = `GoogleTripMap` (vis.gl `APIProvider` + `Map` with `VITE_MAP_ID`, vector, tilt/heading interaction off, transit layer via `useMapsLibrary("maps")`) or, when built with `VITE_FAKE_GOOGLE=1`, `FakeTripMap`: a grey div whose `data-testid="map"` text is `center <lat>,<lng> zoom <z>` or `bounds <s>,<w> <n>,<e>`, with a "Zoom in" button. Props: `initial: MapView` and `onCamera(camera)`; TripView keeps the latest camera for Save this view. Tickets 18+ add pins/children to both maps (the fake will need clickable pin stand-ins). The `APIProvider` lives inside `GoogleTripMap`: move it up if the live adapter needs Maps JS libraries outside the map. The live map has not been opened against real Google yet (ticket 26 manual checks).
- **Initial view:** `initialView` in `trip/src/trips.ts`: saved view, else fit the Places' `position`s (48 px padding), else Europe (50,10 zoom 4). TripView listens to `places` only to read positions; ticket 18 should reuse that listener for pins.
- **Trip writes** (`trip/src/trips.ts`): `createTrip`, `updateTrip` (settings or a camera), `deleteTrip` (pages of 400 per child collection `places`/`stays`/`interests` via `writeBatch`, then the Trip doc). Add a new child collection there and in the rules' `kind in [...]` list.
- **Rules** (`firebase/trip.rules`): create needs all of and only `name, startDate, endDate, timeZone, memberEmails, createdBy, createdAt`. Update is the Member-edit path only (any known field except `memberEmails`, `createdBy`, `createdAt`); ticket 25 adds the add-email and leave paths. Children: Members may read and delete; create/update rules come with tickets 17, 18 and 20 (`isMember(tripId)` helper is there).
- **e2e helpers** (`trip/e2e/emulator.ts`): `seedDoc(path, plainObject)`, `readDoc(path)` (plain object or null; timestamps as ISO strings), `tripIds()`. UI updates from local writes before the server acks, so read back with `expect.poll`. Use `getByLabel("Name", { exact: true })`: the time-zone select's label otherwise matches too.
