# 26: Deploy and live checks

Status: ready-for-human
Blocked by: 21, 22, 23, 24, 25
Spec: `.scratch/trip-map/spec.md`

**What to build:** the trip map app is live at `https://trip-map-fb5680.web.app` with Amsterdam seeded, and the two checks the automated tests can't make are done against live Google. Read `docs/agents/runbook.md` first.

- [ ] Add `https://trip-map-fb5680.web.app/*` to API key 3's allowed websites (no port wildcard)
- [ ] Set per-API daily quotas on the key (Maps JS, Places (New), Routes)
- [ ] Deploy the `trip-map` rules and `firebase deploy --only hosting:trip`; the dashboard site is unaffected
- [ ] Run the seed script with `--prod` and real `--start`/`--end` dates; review each match
- [ ] Live check: Routes returns TRANSIT for a departure weeks ahead. If not, switch the resolved date to the next matching weekday from today
- [ ] Live check: the bottom-sheet layout works on a real phone
- [ ] Live check: the walk, cycle and transit minutes for Rookies → Siberië roughly match the provisioning check (31 / 9 / 23 min)
