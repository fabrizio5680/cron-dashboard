# 20: Stays

Status: resolved
Blocked by: 18
Spec: `.scratch/trip-map/spec.md`

**What to build:** a Member adds a Stay by pasting any link, or none. A Booking.com or Airbnb link fills in check-in, check-out and guests from the URL; any other link is kept as-is and labelled with its domain. The Member places the Stay by Places search or a map tap, types a required name, and optionally a total price in euros. The Stay card shows the source, an open-listing button (when there's a link), dates, guests, total and per-night price, the exact/approximate toggle, the note and the edit footer. Airbnb starts approximate, drawn with a ±400 m circle. Stay pins are red 🛏.

- [x] A pure Stay-link-parse module and its Vitest: Booking `checkin`/`checkout`/`group_adults`; Airbnb `check_in`/`check_out`/`adults`; other domain; short share link; no link; default precision. It never fetches
- [x] Source is derived from `link` when shown and never stored; it sets `precision` only at create
- [x] `totalPriceCents` is stored as integer euro cents; the per-night price is computed when shown
- [x] The precision toggle flips exact and approximate; the circle shows only when approximate
- [x] Rules tests: Stay allowed fields; `checkOut <= checkIn` denied; `guests` must be an integer
- [x] e2e round-trips add with a Booking link, add with an Airbnb link, add with no link, edit, precision toggle and delete

## Comments

Built on branch `trip/20-stays`.

- **Pure module** (`trip/src/stays/stays.ts`): `Stay` type, `parseStayLink(link)` returning `{ source, checkIn?, checkOut?, guests?, precision }`. `source` is the display label: `"Booking.com"` (any `*.booking.com`), `"Airbnb"` (`airbnb.<tld>` / `airbnb.co.<cc>`, including `/l/` share links), the host without `www.` for anything else, or `null` for no link or text that isn't a URL. Dates must be `YYYY-MM-DD` and guests a positive integer, or they are dropped. Also `nights`, `perNightCents` (rounded to the cent, null without both dates or a total), `euros(cents)` (`€450.00`) and `STAY_RED` (`#ea4335`). Ticket 21's panel rows should take the source and price from these.
- **Shared add flow:** the Places search/tap step is now `PickPosition` in `trip/src/places/PlacesPanel.tsx`, and `positionFields(draft)` builds the Google or member position fields for both kinds. Stays store exactly a Place's position fields (`googlePlaceId`, `position`, `positionSource`, `positionFetchedAt`), so ticket 24's refresh, Change place, Move pin and Not on Google can treat both kinds alike.
- **Writes:** `precision` is set from the link only in `AddStay`; editing the link never changes it. Empty optional fields (`link`, `checkIn`, `checkOut`, `guests`, `totalPriceCents`) are left out on create and `deleteField()`-ed on edit. `note` is always written. The precision checkbox ("Approximate location (±400 m)") on the card is a one-field `editChild`. The form refuses check-out on or before check-in before writing.
- **Rules** (`validStay()` in `firebase/trip.rules`): `name` string, `precision` enum, `positionSource` enum with `positionFetchedAt` only for `'google'`, `checkOut > checkIn` when both are set (string compare), `guests` and `totalPriceCents` ints, and `booked` already allowed and required to be a bool, so ticket 23 needs no rules change for the field.
- **Map:** `MapPin` gained `approximate?`, which draws a vis.gl `<Circle radius={400}>` in the pin colour (fake map: `role="img"` named `±400 m around <name>`). Stay pins are red with glyph 🛏 and have the map pin id `stays/<id>`, so they never collide with Place ids. TripView's `openId` holds that id. Ticket 23's grey, smaller booked/unbooked pins need `MapPin` to grow a scale or a look field.
- **Dates** show as `2027-05-01 → 2027-05-04 · 3 nights`. The Booked toggle and minutes are not on the card yet (tickets 23 and 21).
- e2e fixture `g-savoy` ("The Savoy, Damrak, Amsterdam") was added to `trip/src/google/e2e-fixtures.ts`.
