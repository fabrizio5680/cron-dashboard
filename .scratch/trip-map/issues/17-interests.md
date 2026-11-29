# 17: Interests

Status: resolved
Blocked by: 16
Spec: `.scratch/trip-map/spec.md`

**What to build:** Members manage a Trip's Interests. A new Interest gets an automatic palette colour that avoids a same-colour, same-initials clash. Any Member renames it or changes its colour (with a "Looks the same as <Interest>" warning on a clash). Delete is blocked while Places use it. When creating a Trip, a Member can copy Interests from one of their earlier Trips, and the copies keep their colours. This ticket also creates the shared authorship pieces later tickets reuse: `addedBy`/`addedAt` at create, the Member-edit path (`editedBy`/`editedAt`), and the "Added by ana · edited by marco, 2 days ago" footer.

- [x] A pure colour module exports `PALETTE` (8 hexes, in the spec's order), `glyphFor(name)` and `pickColour(existing, newName)`. It is written in erasable TS only and is importable by Node without a build
- [x] Vitest covers the glyph cases (Coffeeshop → C, Cannabis café → CC, Smoker-friendly bar → SB, accents stripped, leading emoji or digit kept) and the pick cases (clash skip, unused first, then least-used, ties to the earlier colour)
- [x] Names are unique per Trip, ignoring case (checked by the app)
- [x] Deleting an Interest in use shows "N Places use this, so move them first" and is blocked
- [x] Copying from an earlier Trip makes fresh docs with `addedBy` set to the copier, keeping colours
- [x] Pure edit-footer module and its Vitest: added only; added + edited; relative time; email prefix
- [x] Rules tests: only palette hexes are accepted (the test imports `PALETTE`, so drift fails); `addedBy == caller` at create and no edit fields; the Member-edit path needs `editedBy == caller` and `editedAt == request.time`; a spoofed `editedBy` is denied; unknown fields are denied
- [x] e2e round-trips create, rename, colour change, delete and copy, and reads them back from the emulator

## Comments

Built on branch `trip/17-interests`.

- **Colour** (`trip/src/interests/colour.ts`): `PALETTE`, `glyphFor(name)`, `pickColour(existing, newName)` and `clashWith(others, name, color)` (the "Looks the same as" check). No imports, erasable TS only: `firebase/test/trip.rules.test.js` imports it as `../../trip/src/interests/colour.ts` with plain Node 24, so the seed script can do the same. The grey No Interest pin (`#5f6368`, "?") is not in the module yet. Ticket 18 adds it where pins are drawn.
- **Child writes** (`trip/src/children.ts`). Reuse these for Places and Stays: `addChild(db, tripId, kind, email, fields)` stamps `addedBy`/`addedAt`; `editChild(db, tripId, kind, id, email, fields)` is the Member-edit path (`editedBy`/`editedAt`); `deleteChild`; `added(email)` for batch writes; `readChild<T>(snap)` turns a listener doc into `{ id, ...data, editedAt: Date }` with pending server times estimated, ready for the footer. The position refresh (ticket 24) must use a plain `updateDoc`, not `editChild`.
- **Rules** (`firebase/trip.rules`): top-level `childCreate(fields)` and `memberEdit(fields)` take the kind's own field list. Required fields and types go in a per-kind `valid*()` (see `validInterest()`). Add `match /places/{id}` and `/stays/{id}` the same way. Ticket 24 adds the refresh path as a second `allow update`. The palette is duplicated in `validInterest()`.
- **Edit footer** (`trip/src/editFooter.ts`): `editFooter({ addedBy, editedBy?, editedAt?, memberEmails, now })`. Under a minute it reads "just now"; otherwise `Intl.RelativeTimeFormat` ("2 days ago").
- **UI**: Trip menu > Interests opens `InterestsPanel` (`trip/src/interests/InterestsPanel.tsx`): a list (glyph + name button), "New Interest" + Add, and an edit sheet with Name, colour radios (accessible name = hex), Save/Delete/Cancel and the footer. `Glyph` is exported for chips and pins. Name uniqueness (ignoring case) and the "N Places use this" block are app-side. TripView now keeps the Places (`{ id, interestId, position }`) and an Interests listener, and passes both down.
- **Copy**: the create form shows "Copy Interests from" (any of the caller's Trips) through a new `children` slot on `TripForm`. `copyInterests` runs after `createTrip`, in one batch. If the copy fails, the Trip already exists and the form shows the error.
- e2e helper `readDocs(collectionPath)` in `trip/e2e/emulator.ts` returns every doc with its `id`.
