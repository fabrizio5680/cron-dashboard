# 03: Offline Firestore cache, the Offline banner and "not synced" marks

Status: resolved
Blocked by: none
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** Firestore keeps its cache on the device, the app knows when it's offline, and edits saved offline are visibly unsynced. See the spec's Offline data and Writes offline sections.

- [x] `trip/src/firebase.ts`: `initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }, TRIP_DATABASE)`; the emulator connection is unchanged
- [x] One online-state module (`navigator.onLine` + `online`/`offline` events) that the later tickets reuse
- [x] A quiet "Offline" banner in the Google Maps idiom
- [x] Place and Stay rows and cards show "not synced" from `metadata.hasPendingWrites` (`includeMetadataChanges: true`)
- [x] The forms for allowed offline edits (Place and Stay edit, booked toggle, Interest rename) close without awaiting the server; a later rejection shows "Couldn't sync your edit to <name>: <reason>" via `errorText`
- [x] e2e: edit a Place offline; the form closes and the row shows "not synced"; go online and the mark clears; the Admin SDK reads the new value
- [x] e2e: a queued edit to a Place deleted meanwhile through the Admin SDK shows the toast once online

## Comments

Built on branch `pwa/03`.

- **Online state** (`trip/src/online.tsx`): `isOnline()` for plain reads (the position refresh skip, ticket 06), `useOnline()` for components (gating, map retry), and `<OfflineBanner />`. The banner is mounted once in `main.tsx`, after `<App>`, so it shows on every route. It's a fixed dark chip, `top: 64px`, centred, `role="status"`, text "Offline", and it never takes a tap. The `navigator.onLine` shortcut is noted in the module.
- **Cache** (`trip/src/firebase.ts`): `initializeFirestore` with `persistentLocalCache` + `persistentMultipleTabManager`. The emulator connection is unchanged.
- **"Not synced"**: `readChild` now adds `pending` (`metadata.hasPendingWrites`). `Place` and `Stay` have `pending?: boolean`, which is never stored. The Places and Stays listeners in `TripView` use `includeMetadataChanges: true`; Interests don't need it. Place rows and Stay rows say "not synced", and both cards say "Not synced" under the title. The class is `.unsynced` (`--warning`, 12px).
  - A position refresh (ticket 24) also marks its item until the server confirms. That is accurate, and it clears fast online.
- **Non-awaited edits**: Place and Stay edit forms and the Interest rename sheet start `editChild`, close at once, and send a later rejection to `onSyncError(name, e)`. The name is the one before the edit. `TripView.syncFailed` shows it in the existing `notice` as "Couldn't sync your edit to <name>: <reason>". `PlaceCard`, `StayCard` and `InterestsPanel` take a new required `onSyncError` prop.
  - The `onSave` handlers stay `async`, so a synchronous validation throw from `updateDoc` still lands in the form's own "Could not save" error.
  - Online, a rules denial on these edits now shows as that notice, not as a form error.
- **Card toggles** (`useFlip`): booked, approximate and pin lock show their Undo notice at once and route rejections to the same sync notice. The second argument of `useFlip` is now `(e) => void`. Delete still awaits and shows the card error; ticket 05 gates it offline.
- **e2e** (`trip/e2e/offline.spec.ts`): uses `context.setOffline`. Firestore reconnects as soon as the `online` event fires, so both tests finish in about 3s. The full trip suite passes: 58.
- **For 09:** check the banner position against the phone header on a real iPhone (safe-area inset). Check that queued edits survive closing the installed app while offline: they live in IndexedDB.
