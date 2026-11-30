# 03: How the Stay paste works

Type: grilling
Status: resolved
Blocked by: 02

## Question

Given what ticket 02 found, what exactly happens when the owner pastes a Booking.com or Airbnb link: what fields a Stay stores (name, price, dates, link, position, position precision), what's auto-filled vs. typed, and how an approximate Airbnb position is shown and corrected?

## Answer

Decided with the owner on 2026-11-29.

1. **Adding a Stay**: the owner pastes a link from any site, or none. For Booking.com and Airbnb, the check-in date, check-out date and guest count are read from the URL (Booking `checkin`/`checkout`/`group_adults`; Airbnb `check_in`/`check_out`/`adults`). Any other link, including a short share link, is saved as-is and labelled with its domain. A Stay with no link has no "open listing" button.
2. **Placing it**: for any source, either a Places search box (hotel name, address, street or area) or a tap on the map. The pin can be dragged afterwards. Only the position and place ID are stored from Places, never its names (EEA terms; see Google Maps Platform for a static page).
3. **Exact or approximate**: the source sets the default. Airbnb starts **approximate**, drawn with a ±400 m circle; everything else starts **exact**. One toggle flips it, for example once the host sends the address after booking. Placement method never changes the flag, because a searched Airbnb street only looks exact.
4. **Fields**:
   - link (optional)
   - source (Booking.com / Airbnb / domain / none)
   - check-in and check-out dates, guests (read from the link or typed; always editable)
   - **name** (typed, required)
   - **total price in €** (typed, optional; the per-night price is worked out from the dates, never stored)
   - position, exact/approximate flag
   - note (optional)
5. **Transit time** (superseded by How a Member picks the transit departure time, issues/12-transit-departure-time.md: the default is now the Trip start date's weekday at 20:00 for every Stay, and a Member can pick a weekday and time): the departure is the Stay's first evening at **20:00 Amsterdam time**, or the Trip's start date at 20:00 if the Stay has no dates. Walking and cycling ignore dates. During the build, make one live check that Routes returns TRANSIT for a date weeks ahead; if not, fall back to the next matching weekday at 20:00.

Rejected: accepting only full Booking.com and Airbnb links; deciding precision by how the pin was placed; always using "now" for transit.
