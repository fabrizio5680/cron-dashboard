# 03: Offline Firestore cache, the Offline banner and "not synced" marks

Status: ready-for-agent
Blocked by: none
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** Firestore keeps its cache on the device, the app knows when it's offline, and edits saved offline are visibly unsynced. See the spec's Offline data and Writes offline sections.

- [ ] `trip/src/firebase.ts`: `initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }, TRIP_DATABASE)`; the emulator connection is unchanged
- [ ] One online-state module (`navigator.onLine` + `online`/`offline` events) that the later tickets reuse
- [ ] A quiet "Offline" banner in the Google Maps idiom
- [ ] Place and Stay rows and cards show "not synced" from `metadata.hasPendingWrites` (`includeMetadataChanges: true`)
- [ ] The forms for allowed offline edits (Place and Stay edit, booked toggle, Interest rename) close without awaiting the server; a later rejection shows "Couldn't sync your edit to <name>: <reason>" via `errorText`
- [ ] e2e: edit a Place offline; the form closes and the row shows "not synced"; go online and the mark clears; the Admin SDK reads the new value
- [ ] e2e: a queued edit to a Place deleted meanwhile through the Admin SDK shows the toast once online
