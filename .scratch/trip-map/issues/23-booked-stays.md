# 23: Booked Stays

Status: resolved
Blocked by: 21
Spec: `.scratch/trip-map/spec.md`

**What to build:** any Member marks a Stay booked, or clears it, from the Stay card, as a normal edit. Several Stays can be booked, with no overlap check. Once any Stay is booked, booked Stays come first, sorted by `checkIn` with undated ones last, showing "✓ Booked" and a check on the 🛏 pin. The rest are dimmed: grey, smaller, tappable pins and a collapsed "Not booked (n)" section ranked by the 15′ score. The Place card lists unbooked Stays greyed below the booked ones. On Trip open, the default selected Stay is the booked one covering today, else the next upcoming booked Stay, else the first booked Stay. Clearing the last booking restores the normal view.

- [x] `booked: true` is stored on the Stay, absent otherwise; it is an allowed field and the rules require a bool
- [x] A pure default-selection module and its Vitest: covers today; next upcoming; first booked; none booked falls back to top-ranked
- [x] The ranking module returns the booked group (by `checkIn`, undated last) and the ranked not-booked group; Vitest covers it
- [x] The routes matrix still includes unbooked Stays
- [x] Rules test: non-bool `booked` denied; setting it uses the Member-edit path
- [x] e2e round-trips book and unbook, and checks the panel order, the collapsed section and the default selection with a fixed date

## Comments

Built on branch `trip/23-booked`.

- **Ranking** (`trip/src/comparison/ranking.ts`): `groupStays(stays, visiblePlaceIds, minutes)` returns `{ booked, notBooked }`, both `StayScore[]`. `booked` is sorted by `checkIn`, undated last, with a stable order on ties. `notBooked` is `rankStays` on the rest. With nothing booked, `booked` is empty and `notBooked` holds every Stay. The matrices still span every placed Stay, booked or not.
- **Default selection** (`trip/src/comparison/selection.ts`): `defaultStay(groups, today)` and `todayIn(timeZone, now)`. "Covers today" means `checkIn <= today < checkOut`, or `today == checkIn` when there is no check-out. It replaces TripView's `?? scores[0]?.stay`. A tapped row still wins.
- **Injectable today:** TripView derives today from `new Date()` in the Trip's time zone, so e2e fixes it with Playwright's `page.clock.setFixedTime(...)`. No app hook is needed. Member-sourced seeds are never refreshed, so a fixed clock does not expire them.
- **Stay card:** a "Booked" checkbox writes `booked: true` or `deleteField()` through `editChild`. No rules change was needed. A new rules test covers set, clear, a non-bool value and missing edit fields.
- **Panel:** booked rows show "✓ Booked". The not-booked group sits in a closed `<details>` "Not booked (n)", greyed by CSS. With nothing booked, the list is as before.
- **Pins:** `MapPin` gained `scale?` (vis.gl `Pin scale`; the fake map uses CSS `scale`). Booked Stays use the glyph `🛏✓`. Once any Stay is booked, the rest are `STAY_GREY` (`#9aa0a6`) at scale 0.75. Ticket 26 should check how `🛏✓` and the smaller grey pin look on a real map.
- **Place card:** `MinutesTable` gets the panel order (booked first). When any Stay is booked, it greys the other rows with class `unbooked`.
- **e2e:** `trip/e2e/booked.spec.ts`. The fake card's Booked checkbox is controlled by the snapshot, so the spec clicks and then asserts, rather than calling `check()`/`uncheck()`.
