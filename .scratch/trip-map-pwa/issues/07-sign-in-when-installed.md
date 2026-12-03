# 07: Sign-in that works in the installed app

Status: ready-for-agent
Blocked by: none
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** `authDomain` becomes `trip-map-fb5680.web.app`. Installed (`display-mode: standalone`), sign-in and "Switch Google account" use `signInWithRedirect`, with `getRedirectResult` read at startup. In the browser they keep the popup. See the spec's Sign-in section.

- [ ] **Manual, owner, before any deploy:** add `https://trip-map-fb5680.web.app/__/auth/handler` to the OAuth client's authorised redirect URIs in the Google Cloud console; confirm `trip-map-fb5680.web.app` is in the Auth authorised domains
- [ ] A pure sign-in method choice (display mode → popup or redirect) with Vitest
- [ ] "Switch Google account" (`trip/src/App.tsx:50`) keeps `prompt: select_account` on both paths
- [ ] `trip/e2e/sign-in.spec.ts` still passes; add a case with `display-mode: standalone` emulated that takes the redirect path against the Auth emulator
