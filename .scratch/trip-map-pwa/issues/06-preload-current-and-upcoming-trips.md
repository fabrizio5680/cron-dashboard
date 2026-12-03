# 06: Preload current and upcoming Trips

Status: resolved
Blocked by: 03
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** on each online load of the Trips list, the app keeps listeners on the Interests, Places and Stays of every Trip whose end date is today or later in the Trip's time zone, so they're on the device before signal drops.

- [x] A pure "preload this Trip?" rule with a Vitest table: ends today, ends tomorrow, ended yesterday, a time-zone edge around midnight
- [x] Listeners start after the Trips list renders and stop on sign-out
- [x] e2e: with two upcoming Trips and one past Trip seeded, load the list online, go offline, reload, open the upcoming Trip never opened before; its lists show; the past Trip shows nothing cached

## Comments

Built on branch `pwa/06`.

- **Rule** (`trip/src/trips.ts`): `preloads(trip, now)` is `trip.endDate >= todayIn(trip.timeZone, now)`, reusing `todayIn` from `comparison/selection.ts`. The Vitest table in `trips.test.ts` covers ends today, ends tomorrow, ended yesterday, and both sides of midnight (Amsterdam already on the next day, New York still on the end date).
- **Listeners** (`TripList` in `trip/src/App.tsx`): an effect keyed on the joined ids of preloaded Trips opens one `onSnapshot` per Interests, Places and Stays collection, with empty callbacks. They exist only to keep the offline cache filled. Effects run after the list renders. Sign-out unmounts `TripList`, and its cleanup stops them. A Trip's settings change doesn't re-subscribe unless the set of ids changes. Listeners run online or offline: offline they read the cache and resume syncing when signal returns.
  - The Trip doc itself needs no listener: the Trips list query already caches it, so an offline `TripView` gets its name and dates.
- **e2e** (`trip/e2e/preload.spec.ts`): seeds Amsterdam and Rome (end 2099) and Paris (ended 2020), each with an Interest, Place and Stay. It loads the list online, goes offline, then opens Rome (never opened): Places, Compare Stays and Interests show. Paris shows its heading but no Places and no Stay. The listeners have no visible sign. The test waits a moment on the list online before going offline, and a `toPass` retries the pair with a longer wait. Going offline the instant the list renders loses the race: the listeners haven't received anything yet. It passed 5 of 5 repeats in 3 to 6s. With the effect disabled it fails.
  - The offline open needs ticket 01's service worker.
- **For 09:** on a phone, load the Trips list on wifi, switch to airplane mode, then open an upcoming Trip never opened before. Its lists should show.
