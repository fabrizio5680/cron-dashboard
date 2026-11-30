---
title: "The trip map works only on its web.app address, so the firebaseapp.com address redirects there"
author: Fabrizio
date: 2026-11-30
branch: trip/design-pass
cost: { minutes: 7, tokens: 46439 }
id: l-31096511
scope: repo
status: active
src: agent
touches:
  - trip/e2e/comparison.spec.ts
  - trip/index.html
  - trip/src/TripMap.tsx
  - trip/src/TripView.tsx
  - trip/src/comparison/ComparisonPanel.tsx
  - trip/src/comparison/ranking.test.ts
  - trip/src/comparison/ranking.ts
  - trip/src/comparison/selection.test.ts
  - trip/src/index.css
  - trip/src/members/MembersPanel.tsx
---

## Decided
Firebase Hosting serves the trip site on two hostnames, trip-map-fb5680.web.app and trip-map-fb5680.firebaseapp.com. The browser Maps key allows only web.app, so on firebaseapp.com Google refuses the map and shows "Sorry! Something went wrong" (console: RefererNotAllowedMapError). The owner chose a redirect in the page over widening the key: an inline script in the page head moves firebaseapp.com visitors to the same path on web.app before anything loads.

## Tried and ruled out
- Adding firebaseapp.com to the key's allowed websites: it works, but leaves the key valid on a second hostname.

## Watch out
- Invite links copy location.origin, so one copied on the wrong hostname would have spread the broken address.
- Google's Maps request metrics show these refusals as 403s on maps-backend.googleapis.com (BaseMap.Javascript), and the page itself can't report them. A quota cut-off logs 429 instead.
- A fake page used to test the map must be served at the real hostname (Playwright page.route on that origin). Injecting a map into the live page after sign-in proved nothing, because the map never mounted.

In the code:
- trip/index.html: the `location.hostname === "trip-map-fb5680.firebaseapp.com"` redirect.
- trip/e2e/hostname.spec.ts: serves dist/index.html on firebaseapp.com and expects the same path on web.app.
- Key restrictions: `gcloud services api-keys list --project cron-dashboard-fb5680` ("API key 3").
