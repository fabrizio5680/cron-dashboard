# 18: Places on the map

Status: ready-for-agent
Blocked by: 17
Spec: `.scratch/trip-map/spec.md`

**What to build:** a Member adds a Place by Places search (storing only `id` and `location` from Google) or by tapping the map. It gets a typed name, an Interest and a note. Its pin shows the Interest colour and initials, or a grey "?" for No Interest. Interest chips filter which Places show. Tapping a pin opens the Place card: name, Interest, note, "Open in Google Maps ↗" and the edit footer. Any Member edits or deletes it. Google names, addresses and ratings are never stored or shown.

- [ ] A search-placed Place stores `googlePlaceId`, `position`, `positionSource: 'google'` and `positionFetchedAt`; a tap-placed one stores `position` and `positionSource: 'member'`
- [ ] Places search goes through the Google adapter with the Essentials field mask; e2e uses the fake
- [ ] The pin is an Advanced Marker with the Interest colour and glyph, with a white border; a missing Interest shows the grey "?"
- [ ] Interest filter chips hide and show Places
- [ ] Open in Google Maps uses `query_place_id` when there is a place ID, and `query=lat,lng` otherwise
- [ ] Rules tests: Place allowed fields; `interestId` and `name` required; `positionFetchedAt` only with `'google'`; the edit path applies
- [ ] e2e round-trips add by search, add by tap, edit and delete
