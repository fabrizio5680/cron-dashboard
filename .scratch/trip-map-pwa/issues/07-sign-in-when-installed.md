# 07: Sign-in that works in the installed app

Status: resolved
Blocked by: none
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** `authDomain` becomes `trip-map-fb5680.web.app`. Installed (`display-mode: standalone`), sign-in and "Switch Google account" use `signInWithRedirect`, with `getRedirectResult` read at startup. In the browser they keep the popup. See the spec's Sign-in section.

- [x] **Manual, owner, before any deploy:** add `https://trip-map-fb5680.web.app/__/auth/handler` to the OAuth client's authorised redirect URIs in the Google Cloud console; confirm `trip-map-fb5680.web.app` is in the Auth authorised domains
- [x] A pure sign-in method choice (display mode → popup or redirect) with Vitest
- [x] "Switch Google account" (`trip/src/App.tsx:50`) keeps `prompt: select_account` on both paths
- [x] `trip/e2e/sign-in.spec.ts` still passes; add a case with `display-mode: standalone` emulated that takes the redirect path against the Auth emulator

## Comments

Built on branch `pwa/07`.

- **Manual Cloud-console step: done by the owner, 2026-12-03** (reported through the coordinator, not done or checked by the agent). On the "Web client (auto created by Google Service)" OAuth client they added `https://trip-map-fb5680.web.app` as an authorised JavaScript origin and `https://trip-map-fb5680.web.app/__/auth/handler` as an authorised redirect URI, keeping the old `firebaseapp.com` handler. They confirmed `trip-map-fb5680.web.app` is in the Firebase Auth authorised domains. No manual step is left open.
- **authDomain** (`trip/src/firebase.ts`): now `trip-map-fb5680.web.app`. The dashboard's config is untouched.
- **Method choice** (`trip/src/signIn.ts`): `signInMethod(standalone)` returns `"redirect"` or `"popup"` (Vitest: `signIn.test.ts`). `googleSignIn(auth, { selectAccount })` reads `matchMedia("(display-mode: standalone)")` and calls `signInWithRedirect` or `signInWithPopup`. Both "Sign in with Google" and "Switch Google account" use it; Switch passes `selectAccount: true`, so `prompt: select_account` holds on both paths.
- **Redirect result** (`trip/src/App.tsx`): `getRedirectResult(auth)` runs once at startup. Success reaches the app through `onAuthStateChanged` as before. A failure shows "Sign-in failed: …" (`role="alert"`) under the sign-in button. Popup errors are still not shown, as before.
- **e2e** (`trip/e2e/sign-in.spec.ts`): the new case emulates standalone with an init script that overrides `matchMedia`, because Playwright's `emulateMedia` has no `display-mode`. It signs in through the Auth emulator's widget in the page itself, lands back on `/`, and asserts no popup opened. Forcing the popup path makes it fail.
- **For ticket 09 (device checks):** on an iPhone home-screen install, check that sign-in and "Switch Google account" redirect to Google and come back signed in, and that a browser tab still uses the popup. The emulator does not exercise the real `/__/auth/handler` on `trip-map-fb5680.web.app`.
