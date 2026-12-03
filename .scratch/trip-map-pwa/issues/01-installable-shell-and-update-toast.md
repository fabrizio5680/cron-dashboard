# 01: Installable app shell and the update toast

Status: ready-for-agent
Blocked by: none
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** the trip map installs and its shell opens with no signal. Add `vite-plugin-pwa` 2.x (`generateSW`, `registerType: 'prompt'`) to `trip/vite.config.ts`. Add the manifest (name "Trip map", short name "Trips", `id`/`start_url`/`scope` "/", `standalone`, `#ffffff` theme and background). Use placeholder icons in a new `trip/public/` until ticket 02 replaces them. Show the "Update available · Reload" toast from `useRegisterSW`. See the spec's PWA tooling and Manifest sections.

- [ ] Precache `index.html`, `assets/*`, the manifest and icons; navigation fallback `index.html`
- [ ] Runtime-cache Google Fonts (stylesheet StaleWhileRevalidate, font files CacheFirst); never intercept Maps, Places, Routes, Firebase or `/__/auth/*` requests
- [ ] `firebase.json` `trip` target: `Cache-Control: no-cache` on `/sw.js`, `/registerSW.js` if emitted, and `/manifest.webmanifest`
- [ ] `trip/index.html` links the manifest, `apple-touch-icon` and `<meta name="theme-color" content="#ffffff">`
- [ ] The worker is off in `vite dev` and on in the e2e build
- [ ] The toast reloads only when tapped
- [ ] e2e: the manifest is served with these fields; the worker controls the page after first load; offline reload still renders the app shell; a changed build shows the toast and nothing reloads until it's tapped
