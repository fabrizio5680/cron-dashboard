# 21: Stay comparison

Status: ready-for-agent
Blocked by: 20
Spec: `.scratch/trip-map/spec.md`

**What to build:** the side panel compares Stays. 🚶 Walk, 🚲 Cycle and 🚆 Transit chips pick the mode. Stays are ranked by how many visible Places are within 15′, with ties broken by median minutes. Each row shows source, price, an "approx. location" flag, the median and a ≤10′/≤20′/≤30′ bar. Selecting a Stay labels every Place pin with its minutes, above the pin. The Place card gains a table of minutes from every Stay in all three modes, with the selected Stay highlighted. The walk and cycle beta warning sits in the panel footer. On a phone the panel is a bottom sheet. Transit uses the default departure (the weekday of the Trip's start date at 20:00, or Friday 20:00 with no start date); the picker comes in ticket 22.

- [ ] One `computeRouteMatrix` per mode (Stays × Places) through the Google adapter; results are held in memory only, never in Firestore or storage
- [ ] The adapter splits a matrix that exceeds the per-request element limit (100 for transit, 625 otherwise)
- [ ] A pure ranking module and its Vitest: count ≤15′, median tie-break, buckets, Interest filter applied
- [ ] A pure transit-departure module and its Vitest: the default from `startDate`'s weekday at 20:00, or Friday 20:00; the next matching date on or after the later of today and `startDate`, in the Trip's time zone
- [ ] The default selected Stay is the top-ranked one; selection drives the pin labels
- [ ] The bottom-sheet layout below a phone breakpoint (verified on a real device in ticket 26)
- [ ] e2e with a fake matrix: the ranking order, pin labels for the selected Stay, the Place card table, and the beta footer present
