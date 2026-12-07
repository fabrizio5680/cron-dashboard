# 09: Deploy and checks on real phones

Status: resolved
Blocked by: 01, 02, 03, 04, 05, 06, 07, 08
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** the PWA is live at `https://trip-map-fb5680.web.app`, checked on real phones for what the emulators can't prove. Read `docs/agents/runbook.md` first.

- [ ] Ticket 07's redirect URI is in the OAuth client before deploying
- [ ] `firebase deploy --only hosting:trip`; the dashboard site is unaffected
- [ ] iPhone (iOS 26): Add to Home Screen; the name and icon are right; redirect sign-in and Switch Google account work inside the installed app
- [ ] iPhone: airplane mode, cold start; the signed-in user, the Trips and an upcoming Trip show, with "Map needs signal"; an offline edit syncs once back online
- [ ] iPhone: after 7+ days without opening the app, the Trips are still there offline (Safari's storage cap)
- [ ] Android Chrome: "Install app" installs; the same airplane-mode checks
- [ ] Desktop Chrome: the popup sign-in still works in a tab
- [ ] Deploy a trivial change; the open app shows "Update available · Reload"

## Comments

2026-12-07: The owner marked this resolved. `npm run deploy --prefix trip` deployed `a4cb337` to `hosting:trip` only, and the live site serves the new bundle. The phone checks above weren't recorded in this ticket; the owner closed it.
