# 23: Booked Stays

Status: ready-for-agent
Blocked by: 21
Spec: `.scratch/trip-map/spec.md`

**What to build:** any Member marks a Stay booked, or clears it, from the Stay card, as a normal edit. Several Stays can be booked, with no overlap check. Once any Stay is booked, booked Stays come first, sorted by `checkIn` with undated ones last, showing "✓ Booked" and a check on the 🛏 pin. The rest are dimmed: grey, smaller, tappable pins and a collapsed "Not booked (n)" section ranked by the 15′ score. The Place card lists unbooked Stays greyed below the booked ones. On Trip open, the default selected Stay is the booked one covering today, else the next upcoming booked Stay, else the first booked Stay. Clearing the last booking restores the normal view.

- [ ] `booked: true` is stored on the Stay, absent otherwise; it is an allowed field and the rules require a bool
- [ ] A pure default-selection module and its Vitest: covers today; next upcoming; first booked; none booked falls back to top-ranked
- [ ] The ranking module returns the booked group (by `checkIn`, undated last) and the ranked not-booked group; Vitest covers it
- [ ] The routes matrix still includes unbooked Stays
- [ ] Rules test: non-bool `booked` denied; setting it uses the Member-edit path
- [ ] e2e round-trips book and unbook, and checks the panel order, the collapsed section and the default selection with a fixed date
