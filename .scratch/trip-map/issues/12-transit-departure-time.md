# 12: How a Member picks the transit departure time

Type: grilling
Status: resolved
Blocked by: none

## Question

Transit minutes now depart at 20:00 on the Stay's first evening (see How the Stay paste works). Should a Member be able to change that? Decide where the control sits (side panel, Place card, or a Trip setting), what it sets (one time of day, or a day and a time), whether the choice is saved for the Trip or for this device only, and how the side panel and pin labels show which departure time they use. The Routes matrix computes minutes live and can't cache them (see Google Maps Platform for a static page), so also decide whether changing the time recomputes everything at once.

## Answer

Decided with the owner on 2026-11-29.

1. **What a Member picks**: a **weekday (Mon–Sun) and a time of day** (15-minute steps). One choice applies to every Stay, so all Stays are compared on the same service. Weekday and time are what change transit service, not the exact date.
2. **Default**: the weekday of the Trip's `startDate` at **20:00** in the Trip's `timeZone`, for every Stay; a Trip with no `startDate` uses Friday 20:00. This **replaces point 5 of How the Stay paste works**: a Stay's own dates no longer set the transit departure.
3. **Saved**: on **this device only**, in localStorage keyed by Trip ID. Nothing in Firestore, no rules change. "Reset to default" clears it.
4. **Control**: when 🚆 Transit is the active mode, its chip reads **"🚆 Transit · Sat 20:00 ▾"**; tapping opens a small picker (Mon–Sun row, time field, Reset to default). The Place card's transit column header shows the same "Sat 20:00". Pin labels stay plain minutes (the active chip names the time). Walk and cycle show no time.
5. **Recompute**: applied when the picker closes, not per keystroke. Only the transit matrix reruns: one `computeRouteMatrix` call, Stays × Places (Amsterdam ≈ 4 × 15 = 60 elements, under the 100-element transit limit). While it runs, old transit minutes stay greyed with a spinner; on failure they stay with a "Transit times failed, retry" note. Results are memoised in memory for the session by weekday and time (never persisted, per the Maps ToS).
6. **Resolved date**: the next date with the chosen weekday on or after the later of today and the Trip's `startDate` (Routes refuses past transit departures). The build-time live check from How the Stay paste works still applies: if a date weeks ahead returns no TRANSIT, use the next matching weekday from today.

Rejected: a fixed time with no control; a time of day only; one calendar date for all Stays; a night relative to each Stay (Stays on different days); each Stay's own first evening as the default; saving the time on the Trip (one Member reshuffles everyone's ranking); not saving at all; a Trip-menu setting (far from the numbers it changes); a Place-card control (the ranking needs one global time).
