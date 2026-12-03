# 08: The "Install app" item

Status: resolved
Blocked by: 01
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** an "Install app" item next to Sign out, in the Trips header (`trip/src/App.tsx:41`) and the Trip menu (`trip/src/TripView.tsx:314`). See the spec's Install item section.

- [x] A pure install-path choice with Vitest: `navigator.install()` present; a deferred `beforeinstallprompt`; iOS Safari (hint sheet); standalone (hidden); none of these (hidden)
- [x] `beforeinstallprompt` is captured at startup and kept for the item
- [x] The iOS sheet says "Tap Share, then Add to Home Screen"
- [x] e2e: the item is hidden with `display-mode: standalone` emulated

## Comments

Built on branch `pwa/08`.

- **Module** `trip/src/install.tsx`: the pure `installPath({ install, deferred, iosSafari, standalone })` returns `"install" | "prompt" | "ios" | null` in the spec's order, standalone first; `isIosSafari(ua, maxTouchPoints)` treats an iPhone/iPad user agent, or a Mac one with touch (iPadOS), as iOS Safari unless it names `CriOS`, `FxiOS` or `EdgiOS`. Vitest: `trip/src/install.test.ts`.
- **Capture:** `captureInstallPrompt()` runs first thing in `main.tsx`. It calls `preventDefault()` on `beforeinstallprompt` (no mini-infobar; the spec has no nag) and keeps the event in a module store read by `useSyncExternalStore`. `appinstalled` clears it, and so does using it (a prompt works once; the browser fires a fresh event after a dismissal).
- **Item:** `<InstallItem />` sits before Sign out in the Trips header (`className="text"`) and in the Trip menu. The iOS hint reuses the `.toast` snackbar, portalled to `body` so `.menu button` styles don't reach it: "Tap Share, then Add to Home Screen · OK", `role="dialog"` named "Install app".
- **Standalone** is read on render from `matchMedia('(display-mode: standalone)')`, as `signIn.ts` does.
- **e2e** `trip/e2e/install.spec.ts`: shown in a tab once an install prompt is offered; hidden with standalone emulated (ticket 07's `matchMedia` override, applied after signing in in a tab, then a reload); the iPhone hint opens and closes. Finding: the headless Chromium build fires a real `beforeinstallprompt` for the e2e build, so the iPhone test removes `navigator.install` and stops that event in an init script to reach the iOS path.
- **For ticket 09:** on Android Chrome, Install app opens the native install dialog and disappears once installed; on an iPhone in Safari it shows the hint; in the installed app on both it is absent. `navigator.install()` is untested on a device (Chromium ships it behind a flag at present).
