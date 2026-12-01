---
title: "Review the trip map's look against a real Google basemap on local emulators, not the fake adapter"
author: Fabrizio
date: 2026-11-30
branch: feat/trip-map
cost: { minutes: 5, tokens: 104517 }
id: l-2ff98a00
scope: repo
status: active
src: agent
touches:
  - trip/src/google/adapter.ts
  - trip/src/google/live.test.ts
  - trip/src/google/live.ts
  - trip/src/positions/positions.ts
  - trip/src/comparison/departure.test.ts
  - trip/src/comparison/departure.ts
  - trip/src/places/placeOrder.test.ts
  - trip/src/places/placeOrder.ts
  - trip/src/stays/stays.test.ts
  - trip/src/stays/stays.ts
---

## Decided
For design review or screenshots of the trip map, build with the emulators but real Google: the owner accepted the small quota cost (about 22 Places searches at seed time, map loads and Route Matrix calls) because the fake adapter draws no basemap, so a review without it misses the pins, minute labels and the transit layer.

## Tried and ruled out
- Fake Google build (VITE_FAKE_GOOGLE=1): it prints the camera as text and puts plain dots for pins. It suits e2e only.
- The live site: an agent can't sign in as the owner there.

## Watch out
- The Amsterdam seed asks "Keep X = Y? (y/n)" once per Place; pipe `yes y |` to accept all.
- The seed writes no Stays: add them over emulator REST (PATCH with "Authorization: Bearer owner").
- Headless Chromium has no WebGL, so the map falls back to raster ("Attempted to load a Vector Map, but failed").
- With two databases in firebase.json the emulator allows everything; the rules PUT returned Not Found before the trip-map database had any document. Visual review doesn't need rules.

In the code:
- `firebase emulators:start --only auth,firestore --project cron-dashboard-fb5680`
- `cd trip && VITE_EMULATORS=1 npm run build && npx vite preview --host 127.0.0.1 --port 4174`
- `yes y | FIRESTORE_EMULATOR_HOST=127.0.0.1:8188 npm run seed:amsterdam --prefix trip -- --start 2027-05-01 --end 2027-05-05`
- Sign in through the Auth emulator popup: #add-account-button, #email-input, #sign-in (see trip/e2e/emulator.ts signIn).
