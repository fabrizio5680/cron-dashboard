# Spec: Trip map as an installable PWA that works on patchy signal

Status: ready-for-agent

Sources: a grilling with the owner on 2026-12-02/03, and two research passes on the same dates (findings summarised under Further Notes). Glossary terms are from `GLOSSARY.md`. The trip map spec is `.scratch/trip-map/spec.md`. This spec adds to it and changes one of its Out of Scope lines (see Out of Scope).

## Problem Statement

Members use the trip map on their phones while they travel: abroad, on roaming, in the metro, in bars with no signal. Today the app has no manifest and no service worker, and Firestore uses its memory cache (`trip/src/firebase.ts:22`). Without signal, a reload or a cold start shows nothing at all. A Member can't open the Trip to check which Stay is booked or what the note on a Place says, at exactly the moment they need it. Nor can they add the app to their Home Screen as an app.

## Solution

Make the trip map an installable PWA that opens and stays useful with no signal:

- **Install:** a manifest and our own icon, so the app installs to the Home Screen and runs full screen. An "Install app" item sits next to Sign out.
- **App shell offline:** a service worker precaches the built app, so the app opens with no signal. When a new version is waiting, a toast says "Update available · Reload".
- **Data offline:**
  - Firestore keeps its cache on the device (`persistentLocalCache`).
  - Current and upcoming Trips are loaded ahead of time, so they're there before signal drops.
  - Opened with no signal, a Trip shows its Place and Stay lists. The map area says "Map needs signal", because Google's terms forbid caching the map.
- **Edits offline:** a Member can edit existing Places and Stays, mark Stays booked or unbooked, and rename Interests.
  - Edits queue and sync when signal returns.
  - Each unsynced item shows a "not synced" mark.
  - Everything else is disabled with "Needs signal": creating, deleting, Members, Trip settings, and Google lookups.
- **Sign-in:** Google sign-in keeps working once the app is installed. Installed, it uses a redirect. In the browser it keeps the popup. The auth domain moves to the app's own origin.

Push notifications are not part of this. They are a later feature.

## User Stories

### Install

1. As a Member, I want to add the trip map to my Home Screen as an app with its own name and icon, so that I open it like any other app.
2. As a Member on Android or desktop Chrome/Edge, I want an "Install app" item next to Sign out, so that I can install without hunting through the browser menu.
3. As a Member on an iPhone, I want "Install app" to show me "Share → Add to Home Screen", because iOS has no install prompt.
4. As a Member who already installed the app, I want the "Install app" item hidden, so that it doesn't nag me.

### Opening without signal

5. As a Member with no signal, I want the installed app to open and show my Trips, so that I'm never left with a blank screen.
6. As a Member with no signal, I want a current or upcoming Trip to show its Places and Stays even if I never opened it on this phone, so that the Trip I'm travelling on is always there.
7. As a Member with no signal, I want the map area to say "Map needs signal" while the lists keep working, so that I can still find a Place, read its note and see which Stay is booked.
8. As a Member whose signal comes back, I want the map to load by itself, so that I don't have to reload.
9. As a Member who loses signal while the map is open, I want the map to keep showing what it already loaded, so that I keep my bearings.
10. As a Member with no signal, I want a quiet "Offline" banner, so that I know why some things are disabled.

### Editing without signal

11. As a Member with no signal, I want to edit an existing Place (name, note, Interest, Rating) or Stay (name, dates, guests, price, link, note, booked), and rename an Interest, so that I can record what I learn on the spot.
12. As a Member who saved an edit offline, I want the form to close straight away, so that it never hangs waiting for the server.
13. As a Member, I want a "not synced" mark on each Place or Stay with an unsynced edit, until the server confirms it, so that I know the others can't see my change yet.
14. As a Member whose offline edit the server rejected (the item was deleted, or I'm no longer a Member), I want a toast that names the item and the reason, and the item to go back to what the server has, so that I'm not misled.
15. As a Member, I want two clashing edits to resolve as last write wins, so that sync never blocks.

### Things that need signal

16. As a Member with no signal, I want Add Place and Add Stay disabled with "Adding needs signal", so that nothing is half-created without a position.
17. As a Member with no signal, I want creating a Trip or Interest, any delete, Members (add, leave, remove), Trip settings, Change place, Move pin and Not on Google disabled with "Needs signal", so that only safe changes queue.
18. As a Member with no signal, I want the comparison to say "Travel times need signal" rather than empty or stale minutes, so that I don't misread it.
19. As a Member, I want the position refresh to wait until the next load with signal, so that it never fails silently offline.

### Updates and sign-in

20. As a Member, I want "Update available · Reload" when a new version is ready, and no reload until I tap it, so that a half-filled form is never lost.
21. As a Member using the installed app on an iPhone, I want Google sign-in and "Switch Google account" to work, so that the installed app isn't a dead end.
22. As a Member in a browser tab, I want sign-in to keep its popup, so that I don't leave the page.

## Implementation Decisions

### PWA tooling

- **Plugin:** `vite-plugin-pwa` 2.x, which officially supports Vite 8, with `strategies: 'generateSW'` and `registerType: 'prompt'`. The React side uses `useRegisterSW` from `virtual:pwa-register/react`.
- **Precache:** `index.html` and `assets/*` (the hashed JS and CSS, including the `firebase` and `vendor` chunks from `trip/vite.config.ts`), plus the manifest and icons. The navigation fallback is `index.html`, matching the hosting rewrite of `**`.
- **Runtime cache:** Google Fonts (`fonts.googleapis.com` stylesheet with StaleWhileRevalidate, `fonts.gstatic.com` font files with CacheFirst), so Roboto renders offline. This is not Maps content.
- **Never intercept:** `maps.googleapis.com`, `maps.gstatic.com`, `places.googleapis.com`, `routes.googleapis.com`, nor any Firebase or Google auth endpoints (`*.googleapis.com` other than fonts, `/__/auth/*`). Google Maps Platform terms forbid caching map content, and Routes durations may not be stored at all.
- **Hosting:** the `trip` target in `firebase.json` gets `Cache-Control: no-cache` on `/sw.js`, `/registerSW.js` (if emitted) and `/manifest.webmanifest`, so a deploy is seen at once.
- **Dev:** the service worker is off in `vite dev`. The e2e build registers it, so tests run against the real worker.

### Manifest and icon

- `name` "Trip map", `short_name` "Trips", `id` "/", `start_url` "/", `scope` "/", `display` "standalone", `theme_color` and `background_color` `#ffffff`.
- **Icon:** our own mark, a pin over a folded-map line in `#0b57d0` on white. It must not imitate the Google Maps logo. It ships as SVG source plus PNG 192, 512, 512 maskable, and a 180 `apple-touch-icon`, linked from `trip/index.html` along with `<meta name="theme-color" content="#ffffff">`. It is designed with `/logo-design`.
- Files live in a new `trip/public/` (served at the site root).

### Install item

- It sits next to Sign out, in the Trips header (`trip/src/App.tsx:41`) and in the Trip menu (`trip/src/TripView.tsx:314`).
- How it installs, in order: `navigator.install()` if present; else the `beforeinstallprompt` event, captured and stored at startup; else on iOS Safari, a small sheet "Tap Share, then Add to Home Screen".
- Hidden when `matchMedia('(display-mode: standalone)')` matches, or when none of the three paths applies (e.g. Firefox desktop).

### Offline data

- `trip/src/firebase.ts` swaps `getFirestore(app, TRIP_DATABASE)` for `initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }, TRIP_DATABASE)`. The emulator connection is unchanged.
- **Preload:** on each online load of the Trips list, the app keeps listeners on the Interests, Places and Stays of every Trip whose end date is today or later in the Trip's time zone. Opening a Trip already caches it. The listeners also run when the list loads offline: they read the cache, and resume syncing when signal returns.
- **Online state:** one small module wraps `navigator.onLine` plus the `online` and `offline` events. The banner, the disabled actions, the map retry and the refresh skip all read it.
  - shortcut: `navigator.onLine` says the network link is up, not that Firestore is reachable; upgrade to Firestore snapshot `fromCache` metadata if captive portals mislead it.

### Writes offline

- Allowed offline: Member edits to existing Places and Stays (including `booked`), and renaming an Interest. They use the existing Member-edit path (`editedBy` plus `editedAt` as `serverTimestamp()`). The rules then see `request.time` when the write lands.
- Forms for allowed edits don't `await` the write. They close once Firestore has accepted it locally. A rejection is caught and shown as a toast, "Couldn't sync your edit to <name>: <reason>", with the reason from `errorText`. Firestore rolls the local copy back itself.
- **"Not synced" mark:** from `doc.metadata.hasPendingWrites` on the list rows and cards (snapshots need `includeMetadataChanges: true`).
- **Known limit:** a queued write that the server rejects after the app was reloaded or closed rolls back with no toast. The toast lives in the page that made the edit; Firestore replays the write later on its own.
- **Clashes:** last write wins. Only the last edit is kept, as today (the trip map spec keeps no history beyond the last edit). An offline clash loses the earlier edit with no trace. The owner accepted this for a few Members.
- **Disabled offline, labelled "Needs signal"** (Add Place and Add Stay say "Adding needs signal"):
  - creating a Trip, Interest, Place or Stay
  - any delete
  - add Member, leave, remove
  - Trip settings and Save this view
  - Change place, Move pin, pin drag and Not on Google (they need Google or the map)
  - A flow opened online refuses at its commit step once signal drops: the Save of Add Place and Add Stay, the Google search and pick, and the map tap of Move pin and Not on Google ("Placing needs signal").

### Map offline

- When the Maps script fails to load, or the app starts offline, the map slot shows "Map needs signal" and the lists render as normal. On the `online` event the map mounts again.
  - Known limit: a Maps load that hangs while online (no load, no error) leaves the slot grey until the next `online` event or a reload.
- A map already loaded stays up when signal drops. Tiles in memory keep showing, and new areas stay grey. That is Google's behaviour; the app doesn't intervene.
- Travel times: the comparison shows "Travel times need signal" when offline and nothing is in session memory. Minutes already in session memory stay shown (they are not stored).
- Position refresh (`trip/src/positions/positions.ts:39`) skips when offline and runs on the next online load. It also re-runs on the `online` event.

### Sign-in

- `authDomain` becomes `trip-map-fb5680.web.app`. Firebase Hosting serves `/__/auth/*` on that site already. The dashboard's own config is untouched.
- Standalone (`display-mode: standalone`): `signInWithRedirect`, with the result read through `getRedirectResult` at startup. In the browser: `signInWithPopup`, as today. "Switch Google account" (`App.tsx:50`) follows the same rule and keeps `prompt: select_account`.
- A redirect that comes back with an error shows a "Sign-in failed: <reason>" alert under the sign-in button.
- **Manual, before deploy:** add `https://trip-map-fb5680.web.app/__/auth/handler` to the OAuth client's authorised redirect URIs in the Google Cloud console. Check that `trip-map-fb5680.web.app` is in the Auth authorised domains (ticket 26 of the trip map added it). Deploying first breaks sign-in.

### Banner and toasts

- The "Offline" banner and the toasts follow the app's existing Google Maps idiom. Nothing comes from the dashboard's design.

## Testing Decisions

Test what a Member sees and what lands in Firestore. Don't test service-worker internals or hook calls. Prior art: `trip/e2e/*.spec.ts` against the emulators, with the fake Google adapter.

1. **Pure logic (Vitest):** the install-path choice (`navigator.install`, deferred prompt, iOS hint, hidden) from a stub of the environment; the "is this Trip preloaded" date rule with a fixed today and time zone; the sign-in method choice from display mode.
2. **e2e (Playwright, emulators, production build with the service worker):**
   - The manifest is served with the decided fields, and the worker controls the page after first load.
   - Cold start offline: load once online, then `context.setOffline(true)` and reload. The Trips list and an upcoming Trip that was never opened show their lists. The map slot shows "Map needs signal".
   - Offline edit: edit a Place offline. The form closes and the row shows "not synced". Go online, and the mark clears and the Admin SDK reads the new value back (per `CODING_STANDARDS.md`).
   - Rejected write: delete a Place through the Admin SDK while the page is offline with an edit queued to it. Go online, and the toast names it.
   - Offline gating: Add Place, Add Stay, delete and Members are disabled with their labels.
   - Update toast: serve a changed build and the toast appears. Nothing reloads until it's tapped.
   - Install item: hidden when emulating `display-mode: standalone`.
3. **Live checks on real phones** (last ticket): see ticket 09.

## Out of Scope

- Push notifications, app badge, Background Sync, Periodic Background Sync and Background Fetch (Chromium-only, and nothing needs them).
- Offline map tiles or caching the Maps script. Already out of scope in the trip map spec, and forbidden by the Maps terms.
- Storing travel times. Unchanged.
- Creating or deleting anything offline, and offline membership changes.
- A clash-resolution screen, or keeping both sides of a clash.
- An install nag or first-visit hint.
- `@serwist/vite`, `navigator.install()`-only flows, Window Controls Overlay, `share_target`, `shortcuts`.
- Any change to the cron dashboard app or its PWA.

**Change to the trip map spec:** its Out of Scope lists "live location". `trip/src/here.ts` has since built it, so that line is stale. This spec leaves it alone, and the next edit of that spec should drop it.

## Further Notes

- Glossary terms only: Trip, Place, Interest, Stay, Member, booked, Listing, Rating.
- Read `docs/agents/runbook.md` before touching Firebase, the emulators or deploy. Run `scripts/check.sh` before committing.
- **Research findings, 2026-12-02/03:**
  - `vite-plugin-pwa` 2.0.0 (2026-10) has peer `vite ^8`, and `@serwist/vite` 9.6.0 isn't confirmed on Vite 8 or rolldown.
  - iOS 26 opens Home Screen sites as web apps by default.
  - Firebase's redirect best practice for `web.app` hosting is a same-origin `authDomain`.
  - Firestore offline writes resolve only on server confirmation.
  - The Web Install API had an Intent to Ship in 2026-09. Its stable milestone isn't confirmed, so the code feature-detects it.
- **Not verified, so ticket 09 checks on devices:**
  - that iOS 26 Home Screen apps keep IndexedDB past Safari's 7-day cap
  - that redirect sign-in completes inside an iOS 26 Home Screen app
  - that a cold start offline restores the signed-in user from the persisted Auth state
