# 24: Keeping Google positions fresh, and correcting them

Status: ready-for-agent
Blocked by: 20
Spec: `.scratch/trip-map/spec.md`

**What to build:** when a Trip opens, any Member's client refreshes Google-sourced positions older than 25 days. It calls Place Details (`id,location`) and writes `position`, `positionFetchedAt: serverTimestamp()`, and a new `googlePlaceId` if the response ID differs. A Google-sourced position older than 30 days is never shown: its pin hides while the refresh runs. If the refresh fails, the client deletes `position` and `positionFetchedAt`, and the item is listed as unplaced with a "Place again" prompt. On the Place and Stay cards, Members correct matches:
- **Change place:** search again with the name filled in.
- **Drag or Move pin:** sets `'member'`, drops `positionFetchedAt`, and keeps `googlePlaceId` and `precision`.
- **Not on Google:** removes `googlePlaceId`, then a tap places the pin.

- [ ] A pure position-freshness module and its Vitest: fresh, due at over 25 days, expired at over 30 days, and member or unplaced skipped
- [ ] The refresh writes no `editedBy` or `editedAt`; Change place, drag and Not on Google are Member edits
- [ ] Rules tests: the refresh path allows only `position`, `positionFetchedAt` and `googlePlaceId` on Google-sourced items, before and after; it is denied if it touches another field or flips `positionSource`; removing the position is allowed
- [ ] e2e with a fake adapter and seeded old timestamps: a stale item is refreshed; an expired item whose refresh fails becomes unplaced; drag, Change place and Not on Google are round-tripped on a Place and a Stay
