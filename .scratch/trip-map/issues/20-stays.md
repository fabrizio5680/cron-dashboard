# 20: Stays

Status: ready-for-agent
Blocked by: 18
Spec: `.scratch/trip-map/spec.md`

**What to build:** a Member adds a Stay by pasting any link, or none. A Booking.com or Airbnb link fills in check-in, check-out and guests from the URL; any other link is kept as-is and labelled with its domain. The Member places the Stay by Places search or a map tap, types a required name, and optionally a total price in euros. The Stay card shows the source, an open-listing button (when there's a link), dates, guests, total and per-night price, the exact/approximate toggle, the note and the edit footer. Airbnb starts approximate, drawn with a ±400 m circle. Stay pins are red 🛏.

- [ ] A pure Stay-link-parse module and its Vitest: Booking `checkin`/`checkout`/`group_adults`; Airbnb `check_in`/`check_out`/`adults`; other domain; short share link; no link; default precision. It never fetches
- [ ] Source is derived from `link` when shown and never stored; it sets `precision` only at create
- [ ] `totalPriceCents` is stored as integer euro cents; the per-night price is computed when shown
- [ ] The precision toggle flips exact and approximate; the circle shows only when approximate
- [ ] Rules tests: Stay allowed fields; `checkOut <= checkIn` denied; `guests` must be an integer
- [ ] e2e round-trips add with a Booking link, add with an Airbnb link, add with no link, edit, precision toggle and delete
