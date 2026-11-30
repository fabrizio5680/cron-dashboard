# 26: Deploy and live checks

Status: ready-for-human
Blocked by: 21, 22, 23, 24, 25
Spec: `.scratch/trip-map/spec.md`

**What to build:** the trip map app is live at `https://trip-map-fb5680.web.app` with Amsterdam seeded, and the two checks the automated tests can't make are done against live Google. Read `docs/agents/runbook.md` first.

- [x] Add `https://trip-map-fb5680.web.app/*` to API key 3's allowed websites (no port wildcard)
- [x] Set per-API daily quotas on the key (Maps JS, Places (New), Routes)
- [x] Deploy the `trip-map` rules and `firebase deploy --only hosting:trip`; the dashboard site is unaffected
- [x] Run the seed script with `--prod` and real `--start`/`--end` dates; review each match
- [x] Live check: Routes returns TRANSIT for a departure weeks ahead. If not, switch the resolved date to the next matching weekday from today
- [ ] Live check: the bottom-sheet layout works on a real phone
- [x] Live check: the walk, cycle and transit minutes for Rookies → Siberië roughly match the provisioning check (31 / 9 / 23 min)

## Comments

Live checks run on 2026-11-30:
- **Key restriction:** the browser key answered with the site's Referer. With no Referer, or with another site's, it returned 403 "Permission denied on the service".
- **Quotas:** set by the owner in the console: Places 500 a day on each of Autocomplete, GetPlace and SearchText, and Routes 2,000 matrix elements a day. Not checked from here.
- **Deploy:** the `trip-map` database is in europe-west4. Its rules and `hosting:trip` are deployed, and `trip-map-fb5680.web.app` and `.firebaseapp.com` were added to the Auth authorized domains.
- **Seed:** `trips/TdnwJsnKqi50KFJaADlL`, Amsterdam, 2027-01-29 to 2027-01-31. All 22 catalogue venues were matched and reviewed (dry run first), and their Ratings were backfilled (ticket 27).
- **Rookies → Siberië,** with live prod positions: walk 31 min, cycle 9 min, transit 20 min (Fri 2027-01-29 10:00 Amsterdam, 60 days ahead). This roughly matches 31/9/23.
- **TRANSIT far ahead:** 151 days out (2027-04-30), Routes returns `ROUTE_NOT_FOUND`. That confirms the 100-day window, and the app's fallback (commit 33cb5f3) handles it.
- **Still open:** the owner's check of the bottom sheet on a real phone.
