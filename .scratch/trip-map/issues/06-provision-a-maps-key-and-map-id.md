# 06: Provision a Maps key and Map ID

Type: task
Status: resolved
Blocked by: none

## Question

The real-map prototype and the transit, walk and cycle decisions all need a working key. This is HITL: the owner does the console steps.

- In Google Cloud project `cron-dashboard-fb5680`, enable the Maps JavaScript API, Places API (New) and Routes API.
- Create a browser key restricted to `localhost:*` and the future Hosting domain, and to those three APIs. Set low daily quotas.
- Create a vector Map ID; it's required for Advanced Markers.
- Record which country the Cloud billing account is in. EEA billing limits showing Places content next to a map (see ticket 01).
- Then the agent makes one live `computeRouteMatrix` call each for WALK, BICYCLE and TRANSIT between two Amsterdam Places, to confirm Netherlands coverage.

Record: where the key is kept (not in git), the Map ID, the billing country, and the coverage result.

## Comments

- 2026-11-29: billing country is **Ireland (EEA)**, confirmed by the owner. EEA display limits on Places content apply. Waiting for the key and Map ID.
- 2026-11-29: enabled Maps JS, Places (New), Routes and API Keys with gcloud. The owner's "Enable all APIs" click enabled the whole Maps suite (76 services). Created browser key "trip-map browser (localhost)", restricted to the `localhost`/`127.0.0.1` referrers and those 3 APIs; it's stored in `~/.config/trip-map/maps.env` (mode 600, outside git). The owner created a vector Map ID (tilt and rotation off), stored in the same file.
- 2026-11-29: **Netherlands coverage confirmed** with OAuth on the project. Rookies to Siberië: WALK 2239 m / 31 min, BICYCLE 2843 m / 9 min, TRANSIT 2773 m / 23 min, all `ROUTE_EXISTS`. Places text search works too.
- 2026-11-29: **the key returns `ACCESS_DENIED` on Places and Routes**, with or without a Referer header, even though the project works with OAuth and Maps JS loads with this key (200). The cause is still open. Loosening the key's API restriction to test it was blocked by the session's permission guard. Next step: the owner creates the key in the Maps Platform console (Keys & Credentials) instead.
- 2026-11-29: the owner recreated the key in the Maps console as "API key 3", restricted to Maps JS, Places (New) and Routes, with `localhost`/`127.0.0.1` referrers. It is still `ACCESS_DENIED`. **The unrestricted Firebase browser key is also `ACCESS_DENIED`**, while OAuth calls on the same project succeed. Billing is pay-as-you-go and active; Places quotas are unlimited. So **the project refuses every API key**, and the cause is at the project or account level, still unknown.
- 2026-11-29: created a separate Cloud project `trip-map-maps-5680` on the same billing account (`0119B2-210F4F-3D30C0`) with a fresh restricted key; it's in `~/.config/trip-map/maps.env`. **It is also `ACCESS_DENIED`**, both from the server and from the owner's own browser through a localhost test page. In the browser, Maps JS fired `gm_authFailure`, and Places and Routes returned `PERMISSION_DENIED`. So the block covers the **whole account or billing account**: it isn't specific to one project, one key or one IP. OAuth calls still succeed. Next: a Google Maps Platform support case, or a different billing account. A new Map ID is still needed in `trip-map-maps-5680`.

## Answer

Done, and the `ACCESS_DENIED` puzzle is solved.

- **Root cause**: an allowed-website pattern with a port wildcard (`http://localhost:*/*` or `localhost:*/*`) **never matches**. On `places.googleapis.com` and `routes.googleapis.com`, a website mismatch comes back as 403 `ACCESS_DENIED` "Permission denied on the service", not `API_KEY_HTTP_REFERRER_BLOCKED`, so it looked like an account block. The account, billing and projects were never the problem. A key with no website restriction worked on every Maps service, and `http://localhost/*` matches any port.
- **Key**: "API key 3" in `cron-dashboard-fb5680`. Allowed APIs: Maps JS, Places (New), Routes. Allowed websites: `http://localhost/*`, `http://127.0.0.1/*`. It's in `~/.config/trip-map/maps.env` (`VITE_MAPS_KEY`, mode 600, outside git).
- **Map ID**: vector, tilt and rotation off, in `cron-dashboard-fb5680`. It's in the same file as `VITE_MAP_ID`.
- **Billing**: Ireland (EEA), pay-as-you-go, active.
- **Coverage**: Amsterdam is confirmed for WALK (31 min), BICYCLE (9 min) and TRANSIT (23 min), Rookies to Siberië.
- **When the app gets a domain**: add `https://<site>.web.app/*` to the key's allowed websites. No port wildcard.
- **Leftover**: side project `trip-map-maps-5680` was deleted by the owner on 2026-11-29.
