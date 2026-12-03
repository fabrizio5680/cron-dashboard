# 06: Preload current and upcoming Trips

Status: ready-for-agent
Blocked by: 03
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** on each online load of the Trips list, the app keeps listeners on the Interests, Places and Stays of every Trip whose end date is today or later in the Trip's time zone, so they're on the device before signal drops.

- [ ] A pure "preload this Trip?" rule with a Vitest table: ends today, ends tomorrow, ended yesterday, a time-zone edge around midnight
- [ ] Listeners start after the Trips list renders and stop on sign-out
- [ ] e2e: with two upcoming Trips and one past Trip seeded, load the list online, go offline, reload, open the upcoming Trip never opened before; its lists show; the past Trip shows nothing cached
