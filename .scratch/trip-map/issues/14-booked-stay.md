# 14: What changes when a Stay is booked

Type: grilling
Status: resolved
Blocked by: none

## Question

Can a Member mark one Stay in a Trip as booked? Decide whether a Trip can have at most one booked Stay or several (for example, one per set of dates), where it's stored (a field on the Stay, or on the Trip), and who may set or clear it. Decide what changes once a Stay is booked: the side panel ranking (see How a Stay comparison looks), default pin labels, and whether the other Stays are hidden, dimmed or kept.

## Answer

Decided with the owner on 2026-11-29. This adds to Data model and Firestore rules, How a Stay comparison looks, and What edit history Places and Stays keep.

1. **Booking exists**: a Member can mark a Stay booked in the app. Rejected: no booked state, where Members delete the losing Stays and lose them if the booking falls through; a "BOOKED" note, which the ranking can't see.
2. **Several allowed**: any number of Stays per Trip can be booked (for example, a split trip), each with its own `checkIn` and `checkOut`. There's no overlap check and no overlap warning. Rejected: at most one per Trip; one per date range, which only the app could check, because rules can't query other Stays.
3. **Storage and who**: `booked: true` on the Stay doc, absent otherwise. Add it to the Stay's allowed fields, and the rules require it to be a bool. Any Member sets or clears it from the Stay card. It's a normal edit (`editedBy` and `editedAt`), with no `bookedBy`. Rejected: `bookedStayIds` on the Trip, which needs cleanup when a Stay is deleted.
4. **Unbooked Stays, once any Stay is booked**: they're dimmed and kept. Their 🛏 pins are grey and smaller but tappable. The side panel puts them in a collapsed "Not booked (n)" section below the booked ones. The Place card's minutes table shows them greyed, below the booked rows. The routes matrix still includes them. Clearing the last booking restores the normal view. Rejected: hiding them; leaving them unchanged apart from a badge.
5. **Booked section**: sorted by `checkIn`, with undated Stays last. The 15′ score ranking applies only within "Not booked". It shows "✓ Booked" on the panel row and the Stay card, and a check on the 🛏 pin.
6. **Default selection** (it drives the minute labels on the pins): when the Trip opens, the booked Stay whose dates cover today; otherwise the next upcoming booked Stay; otherwise the first booked Stay; and with nothing booked, the current behaviour. A Member can still select any Stay by hand.
7. **Glossary**: the Stay entry now says it can be booked, and no longer says "a candidate, not a booking".
