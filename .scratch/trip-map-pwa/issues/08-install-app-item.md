# 08: The "Install app" item

Status: ready-for-agent
Blocked by: 01
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** an "Install app" item next to Sign out, in the Trips header (`trip/src/App.tsx:41`) and the Trip menu (`trip/src/TripView.tsx:314`). See the spec's Install item section.

- [ ] A pure install-path choice with Vitest: `navigator.install()` present; a deferred `beforeinstallprompt`; iOS Safari (hint sheet); standalone (hidden); none of these (hidden)
- [ ] `beforeinstallprompt` is captured at startup and kept for the item
- [ ] The iOS sheet says "Tap Share, then Add to Home Screen"
- [ ] e2e: the item is hidden with `display-mode: standalone` emulated
