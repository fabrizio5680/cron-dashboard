# 01: Installable app shell and the update toast

Status: resolved
Blocked by: none
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** the trip map installs and its shell opens with no signal. Add `vite-plugin-pwa` 2.x (`generateSW`, `registerType: 'prompt'`) to `trip/vite.config.ts`. Add the manifest (name "Trip map", short name "Trips", `id`/`start_url`/`scope` "/", `standalone`, `#ffffff` theme and background). Use placeholder icons in a new `trip/public/` until ticket 02 replaces them. Show the "Update available · Reload" toast from `useRegisterSW`. See the spec's PWA tooling and Manifest sections.

- [x] Precache `index.html`, `assets/*`, the manifest and icons; navigation fallback `index.html`
- [x] Runtime-cache Google Fonts (stylesheet StaleWhileRevalidate, font files CacheFirst); never intercept Maps, Places, Routes, Firebase or `/__/auth/*` requests
- [x] `firebase.json` `trip` target: `Cache-Control: no-cache` on `/sw.js`, `/registerSW.js` if emitted, and `/manifest.webmanifest`
- [x] `trip/index.html` links the manifest, `apple-touch-icon` and `<meta name="theme-color" content="#ffffff">`
- [x] The worker is off in `vite dev` and on in the e2e build
- [x] The toast reloads only when tapped
- [x] e2e: the manifest is served with these fields; the worker controls the page after first load; offline reload still renders the app shell; a changed build shows the toast and nothing reloads until it's tapped

## Comments

Built on branch `pwa/01`.

- **Plugin** (`trip/vite.config.ts`): `vite-plugin-pwa` 2.0.0 plus `workbox-window` 7.4 (dev deps). `generateSW`, `registerType: "prompt"`, `injectRegister: false`: the only registration is `useRegisterSW` in `trip/src/UpdateToast.tsx`, so no `registerSW.js` is emitted and `firebase.json` sets `no-cache` on `/sw.js` and `/manifest.webmanifest` only. Types come from `/// <reference types="vite-plugin-pwa/react" />` in `trip/src/vite-env.d.ts`.
- **Precache:** `globPatterns: ["index.html", "assets/*"]`; the plugin adds the manifest, the manifest icons and `apple-touch-icon.png` (`includeAssets`). 11 entries, about 840 KiB. `navigateFallback: "index.html"`, with `/__/*` denylisted so Firebase's `/__/auth/*` and `/__/firebase/*` always reach the network (ticket 07's same-origin `authDomain` depends on this).
- **Runtime cache:** only `fonts.googleapis.com` (StaleWhileRevalidate) and `fonts.gstatic.com` (CacheFirst, 1 year, 30 entries). Workbox handles nothing else cross-origin, so Maps, Places, Routes and Firebase are never intercepted.
- **Manifest link:** the plugin injects `<link rel="manifest">` into the built `index.html`, so the source file carries only a comment there (a second link would duplicate it). `theme-color` and `apple-touch-icon` are in the source.
- **Icons:** placeholders in `trip/public/` (a blue disc on white): `pwa-192.png`, `pwa-512.png`, `pwa-maskable-512.png`, `apple-touch-icon.png`. Ticket 02 should replace these files under the same names, or update the manifest `icons` and `includeAssets` in `vite.config.ts`.
- **Toast:** `UpdateToast` renders under `<App>` in `main.tsx`, as `<p role="status" class="toast">Update available · <button class="link">Reload</button></p>`: a dark snackbar fixed at the bottom centre. Reload calls `updateServiceWorker(true)`; nothing else reloads. Ticket 06's sync-error toasts can reuse `.toast`.
- **Dev:** `devOptions.enabled` stays at its default `false`, so `vite dev` registers no worker; the e2e build (a production build) does.
- **e2e** (`trip/e2e/pwa.spec.ts`, needs no emulator data): manifest fields and icons served; `index.html` links; the worker controls the page after the first load; an offline reload and an offline deep link still render the sign-in shell; a changed `dist/sw.js` (the test appends a comment, since `vite preview` serves `dist/` live, and restores it after) shows the toast, the page survives 1 s untouched, and tapping Reload reloads it. Playwright's `context.route` did not intercept the worker's update fetch, hence the on-disk change.
- **For ticket 09:** check on a phone that the app installs with the manifest name and icon, and that the toast appears after a deploy.

