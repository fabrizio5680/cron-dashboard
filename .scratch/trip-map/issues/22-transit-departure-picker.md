# 22: Transit departure picker

Status: resolved
Blocked by: 21
Spec: `.scratch/trip-map/spec.md`

**What to build:** when 🚆 Transit is active, its chip reads "🚆 Transit · Sat 20:00 ▾". Tapping it opens a picker with a Mon–Sun row, a time in 15-minute steps and Reset to default. The choice applies to every Stay and is saved on this device only (localStorage keyed by Trip ID). Closing the picker reruns only the transit matrix, memoised for the session by weekday and time. While it runs, old minutes stay greyed with a spinner; on failure they stay, with a "Transit times failed, retry" note. The Place card's transit column header shows the same time.

- [x] Nothing about the departure is written to Firestore; Reset to default clears the saved value
- [x] Recompute happens on close, not per keystroke; walk and cycle matrices don't rerun
- [x] Returning to an earlier weekday and time uses the session memo without a new call
- [x] e2e: change the time and assert only one transit matrix call (fake adapter counts calls), the labels update, and the failure path shows the retry note

## Comments

Built on branch `trip/22-transit-picker`.

- **State:** TripView holds `chosen: Departure | null` (null means the Trip's default) and passes `departure`, `fallback` and `onDeparture` to `ComparisonPanel`. `savedDeparture` / `saveDeparture` in `comparison/departure.ts` keep it in localStorage under `trip-map:departure:<tripId>`; null removes the key. Nothing goes to Firestore.
- **Picker:** `DeparturePicker` in `ComparisonPanel.tsx`. It is a `role="dialog"` named "Transit departure", with Mon–Sun chips, a "Time" select in 15-minute steps, Reset to default and Done. Edits stay in a draft until Done, so only closing the picker changes the departure, and only the TRANSIT `useMatrix` key changes. Tapping the active Transit chip toggles the picker.
- **Retry:** `MatrixState` gained `retry()`. It bumps an attempt counter in `useMatrix`'s effect deps; the failed run was already dropped from the memo. The failure note reads "Transit times failed, retry" (or "Travel" for walk/cycle) followed by Google's message. A `role="status"` spinner shows while pending. The stay list was already greyed through `aria-busy`. The map pin labels are not greyed, so `MapPin` stays untouched for ticket 23.
- **Fake Google:** `createFakeGoogle` returns `calls` (matrix calls per mode) and `failing: Set<Mode>` (modes whose matrix rejects). In e2e builds `main.tsx` exposes it as `window.fakeGoogle`. `trip/e2e/transit.spec.ts` drives both.
- The Place card's transit header now reads "🚆 Transit · Sat 20:00" (comparison.spec updated).
