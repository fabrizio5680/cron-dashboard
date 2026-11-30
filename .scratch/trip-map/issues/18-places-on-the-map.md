# 18: Places on the map

Status: resolved
Blocked by: 17
Spec: `.scratch/trip-map/spec.md`

**What to build:** a Member adds a Place by Places search (storing only `id` and `location` from Google) or by tapping the map. It gets a typed name, an Interest and a note. Its pin shows the Interest colour and initials, or a grey "?" for No Interest. Interest chips filter which Places show. Tapping a pin opens the Place card: name, Interest, note, "Open in Google Maps ↗" and the edit footer. Any Member edits or deletes it. Google names, addresses and ratings are never stored or shown.

- [x] A search-placed Place stores `googlePlaceId`, `position`, `positionSource: 'google'` and `positionFetchedAt`; a tap-placed one stores `position` and `positionSource: 'member'`
- [x] Places search goes through the Google adapter with the Essentials field mask; e2e uses the fake
- [x] The pin is an Advanced Marker with the Interest colour and glyph, with a white border; a missing Interest shows the grey "?"
- [x] Interest filter chips hide and show Places
- [x] Open in Google Maps uses `query_place_id` when there is a place ID, and `query=lat,lng` otherwise
- [x] Rules tests: Place allowed fields; `interestId` and `name` required; `positionFetchedAt` only with `'google'`; the edit path applies
- [x] e2e round-trips add by search, add by tap, edit and delete

## Comments

Built on branch `trip/18-places`.

- **Adapter change:** `PlaceHit` is now `{ id, label }` with no position. Picking a hit calls `getPlaceLocation(id)`, which is what stores the position. The fake's fixtures still carry `location` per Place. `label` is the prediction text: it is shown only in the search results, never pre-fills the name and is never stored.
- **Live adapter** (`trip/src/google/live.ts`): Places (New) over REST. Search is `places:autocomplete` (field mask `suggestions.placePrediction.placeId,suggestions.placePrediction.text.text`, a 20 km bias around the map centre). Location is `GET places/<id>` with mask `id,location`. A session token runs from the first search to the next `getPlaceLocation`, so the Autocomplete calls are free. A 404 returns null and any other non-200 throws Google's message. "Closed" is not detected, because `businessStatus` is not an Essentials field: ticket 24 must decide. `computeMatrix` still rejects (ticket 21). Vitest stubs `fetch`. Not yet run against real Google (ticket 26).
- **Data:** `trip/src/places/places.ts` has the `Place` type, `mapsLink` (always sends `query=lat,lng`, plus `query_place_id` when there is one) and `pinLook` (Interest colour and glyph, or grey `#5f6368` "?" "No Interest"). `note` is always written, `''` when empty. A search add writes `googlePlaceId`, `position`, `positionSource: 'google'` and `positionFetchedAt: serverTimestamp()`. A tap add writes `position` and `positionSource: 'member'`.
- **Rules:** `validPlace()` requires `name`, `interestId` and `positionSource` in `['google','member']`, and allows `positionFetchedAt` only with `'google'`. Because of that, the Member edit path denies flipping to `'member'` while `positionFetchedAt` is still set: a drag or Move pin (ticket 24) must `deleteField()` it in the same write. `position` and `googlePlaceId` are not type-checked.
- **Map:** `TripMap` takes `pins: MapPin[]`, `onPin(id)`, `onTap?` (set only while Add Place is open, and it `stop()`s Google's own POI card) and `card?: { at, content, onClose }` (an `InfoWindow` at the position with `pixelOffset [0,-40]`). Google pins are `AdvancedMarker` + `Pin` (white border and glyph, `glyphText`). In the fake, pins are buttons named `Pin: <name>` whose text is the glyph, a "Tap the map" button taps at `FAKE_TAP` (`trip/src/google/e2e-fixtures.ts`), and the card renders under them with a Close button. Ticket 20's Stay pins and ticket 21's minute labels can extend `MapPin`.
- **UI** (`trip/src/places/PlacesPanel.tsx`): `InterestChips` (`aria-pressed`, all on by default; No Interest Places are never hidden), `AddPlace` (search hits, or a map tap, then the Name / Interest / Note form) and `PlaceCard` (name, Interest, note, Open in Google Maps ↗, Edit, Delete, edit footer). The bar with "Add Place" and the chips shows only when no sheet is open, so its labels don't collide with sheet buttons in tests. The new Place's card opens after it is added. There's no draft pin on the map before Save. Change place and Move pin are ticket 24.
