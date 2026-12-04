---
title: "Review the trip map's look with npm run capture: real Google basemap, local emulators, sample data"
author: Fabrizio
date: 2026-12-04
branch: chore/trip-retro-guardrails
cost: { minutes: 3, tokens: 36681 }
id: l-9f05497b
scope: repo
status: active
replaces: l-2ff98a00
src: agent
touches:
  - ".scratch/trip-map/issues/29-phone-sheet-band.md"
  - trip/DESIGN.md
  - trip/e2e/booked.spec.ts
  - trip/e2e/comparison.spec.ts
  - trip/e2e/gating.spec.ts
  - trip/e2e/stays.spec.ts
  - trip/e2e/transit.spec.ts
  - trip/package-lock.json
  - trip/package.json
  - trip/src/TripMap.tsx
---

## Decided
For a design review or screenshots of the trip map, run `npm run capture --prefix trip`. It builds with the emulators but real Google: the owner accepted the small quota cost (map loads and Route Matrix calls) because the fake adapter draws no basemap, so a review without it misses the pins, minute labels and the transit layer. It saves desktop, phone at peek and at half height, and the Interest form, which are the views the Trip view's direction contract names.

## Tried and ruled out
- Fake Google build (VITE_FAKE_GOOGLE=1): it prints the camera as text and puts plain dots for pins. It suits e2e only.
- The live site: an agent can't sign in as the owner there.
- Hand-written screenshot scripts: a reviewer was sent captures older than the last CSS edit, the half-height phone view was missed, and a leaked `vite preview` held port 4174 so the next e2e run failed.

## Watch out
- Headless Chromium has no WebGL, so the map falls back to raster ("Attempted to load a Vector Map, but failed").
- The script refuses a dist/ older than src/; it serves on 4175 in-process so it can't collide with e2e on 4174.

In the code:
- trip/scripts/capture.mjs, npm script `capture`, output in trip/captures/ (gitignored)
