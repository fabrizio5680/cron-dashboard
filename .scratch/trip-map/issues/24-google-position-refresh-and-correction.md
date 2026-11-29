# 24: Keeping Google positions fresh, and correcting them

Status: resolved
Blocked by: 20
Spec: `.scratch/trip-map/spec.md`

**What to build:** when a Trip opens, any Member's client refreshes Google-sourced positions older than 25 days. It calls Place Details (`id,location`) and writes `position`, `positionFetchedAt: serverTimestamp()`, and a new `googlePlaceId` if the response ID differs. A Google-sourced position older than 30 days is never shown: its pin hides while the refresh runs. If the refresh fails, the client deletes `position` and `positionFetchedAt`, and the item is listed as unplaced with a "Place again" prompt. On the Place and Stay cards, Members correct matches:
- **Change place:** search again with the name filled in.
- **Drag or Move pin:** sets `'member'`, drops `positionFetchedAt`, and keeps `googlePlaceId` and `precision`.
- **Not on Google:** removes `googlePlaceId`, then a tap places the pin.

- [x] A pure position-freshness module and its Vitest: fresh, due at over 25 days, expired at over 30 days, and member or unplaced skipped
- [x] The refresh writes no `editedBy` or `editedAt`; Change place, drag and Not on Google are Member edits
- [x] Rules tests: the refresh path allows only `position`, `positionFetchedAt` and `googlePlaceId` on Google-sourced items, before and after; it is denied if it touches another field or flips `positionSource`; removing the position is allowed
- [x] e2e with a fake adapter and seeded old timestamps: a stale item is refreshed; an expired item whose refresh fails becomes unplaced; drag, Change place and Not on Google are round-tripped on a Place and a Stay

## Comments

Built on branch `trip/24-positions`.

- **Freshness** (`trip/src/positions/freshness.ts`): `freshness(item, now)` is `fresh`, `due` (over 25 days), `expired` (over 30 days) or `skip` (Member-sourced, or no position). A Google position with no `positionFetchedAt` counts as expired. `readChild` now turns `positionFetchedAt` into a Date, and `Place` and `Stay` carry `positionFetchedAt?: Date`.
- **Refresh** (`refreshPosition` in `trip/src/positions/positions.ts`): TripView runs it once per item per open, for `due` and `expired` items, as soon as Places and Stays load. Expired pins are filtered out of the map until the refresh lands. It is a plain `updateDoc` with no edit fields. Google answering null (404) removes `position` and `positionFetchedAt` and keeps `googlePlaceId` and `positionSource: 'google'`. A thrown error (network, quota) removes them only when the position is already expired. A `due` one is still storable for up to 5 days and the next open retries it. **Closed places are not detected:** `businessStatus` is not an Essentials field, so a closed place keeps refreshing and Members fix it with Change place. Refresh failures show as a status notice.
- **Rules:** `positionRefresh()` in `firebase/trip.rules` is a second `allow update` on Places and Stays, beside `memberEdit`. It needs `positionSource == 'google'` before and after and changes limited to `position`, `positionFetchedAt` and `googlePlaceId`. It also requires a written `positionFetchedAt` to equal `request.time`, so a client can't push the fetch time into the future.
- **Corrections:** the cards get `Change place` and `Move pin` (`FixButtons` in `PlacesPanel.tsx`, via an `onFix(mode)` prop on `PlaceCard` and `StayCard`). Change place is `PickPosition` with `initialQuery` = the name and an `alternative` slot holding "Not on Google: place by hand". The sheet is `FixPosition` (`trip/src/positions/FixPosition.tsx`), shown in TripView's `fix` panel. `changePlace` (a search hit writes `positionFields`, and a hand tap also deletes `googlePlaceId` and `positionFetchedAt`) and `movePin` (`'member'`, deletes `positionFetchedAt`, keeps `googlePlaceId` and `precision`) are Member edits through `editChild`.
- **Drag:** `TripMap` now needs an `onDrag(pinId, at)` prop. Google pins use `AdvancedMarker onDragEnd`, which makes every pin draggable. The fake map draws a "Drag <name>" button per pin that drops it at `FAKE_DRAG`. Stay pin ids are `stays/<id>`, and TripView splits them back.
- **Unplaced:** items with no position are listed in the bottom bar under "Not on the map:" as "Place again: <name>" buttons, which open Change place.
- **Fake Google:** a fixture place may list `formerIds`. Asking for one of them returns the new `id`. `g-rookies` has `formerIds: ["g-rookies-old"]`. `seedDoc` in `trip/e2e/emulator.ts` now writes a `Date` as a Firestore timestamp.
- Not run against real Google, and drag is not tried on a real map (ticket 26).
- **Open, awaiting the owner's decision (review):** on a thrown error (network, quota) the refresh keeps a `due` position and removes it only once expired. This differs from spec line 222, which removes `position` and `positionFetchedAt` on any refresh failure. The behaviour is kept as built until the owner decides.
