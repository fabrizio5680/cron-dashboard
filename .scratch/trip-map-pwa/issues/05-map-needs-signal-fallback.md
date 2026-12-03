# 05: "Map needs signal" and a cold start offline

Status: resolved
Blocked by: 01, 03
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** opened with no signal, a Trip shows its lists, and the map slot says "Map needs signal". See the spec's Map offline section.

- [x] When the Maps script fails to load or the app starts offline, the map slot shows "Map needs signal"; lists, cards and the bar render as usual
- [x] On the `online` event, the map mounts again without a reload
- [x] A map already loaded stays up when signal drops
- [x] e2e: load a Trip online, go offline, reload; the Trip's lists show, with "Map needs signal"; go online and the map mounts (the fake map in e2e)

## Comments

Built on branch `pwa/05`.

- **Map slot** (`trip/src/TripMap.tsx`): `TripMap` is now a gate around the real or fake map. It shows the map once Maps has loaded. While offline, or after a failed load, it shows "Map needs signal" (`.map-needs-signal`, the map's grey). While a load is in flight online, the slot is empty grey, so "needs signal" never flashes on a good connection. The gate reads `useOnline()` from `trip/src/online.tsx`; TripView is untouched.
- **Retry**: a failed or never-tried load runs again on the `online` event (the effect keys on `useOnline()`), with no reload. A load that fails while `navigator.onLine` stays true waits for the next `online` event, or a reload.
- **Own script load**: vis.gl 1.10.2 keeps a failed load in module state (`loadingStatus` FAILED, `serializedApiParams` set), so a remounted `<APIProvider>` never gets back to LOADED. So `loadMaps()` loads `maps/api/js?key=…&loading=async&callback=…` itself before `<APIProvider>` mounts. The provider then adopts the loaded `google.maps.importLibrary` (it logs a dev notice about this). A failed script tag is removed and the promise is cleared, so the next try adds a new tag. The cost: vis.gl's `solution_channel` / usage-attribution params are no longer sent. That is telemetry only.
- **Stays up**: `mapsLoaded` is module state and never resets, so a loaded map survives signal drops and later Trip navigations without a flash.
- **Fake map**: the same gate, with a load that always resolves, so e2e sees the offline start and the `online` remount.
- **Checked against real Google** (a throwaway dev harness with the real key, Maps requests aborted through Playwright): the slot said "Map needs signal". After the abort was lifted and the page went offline then online, a real `.gm-style` map mounted with one script tag. The map stayed up after `setOffline(true)`.
- **e2e** (`trip/e2e/map-offline.spec.ts`): load a Trip and see the map. Go offline: the map stays. Reload offline: the Places list shows from the cache, with "Map needs signal" and no map. Go online: the map mounts.
- **For 09:** on a phone, open the installed app in airplane mode. Check that the map slot says "Map needs signal" and the lists show. Turn signal back on and check that the map appears without a reload.
