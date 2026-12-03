---
title: "The trip map loads the Google Maps script itself, because the map library never retries a failed load"
author: Fabrizio
date: 2026-12-03
branch: feat/trip-map-pwa
cost: { minutes: 34, tokens: 40909 }
id: l-5f0f1703
scope: repo
status: active
src: agent
touches:
  - trip/.gitignore
  - ".scratch/trip-map-pwa/issues/08-install-app-item.md"
  - trip/e2e/install.spec.ts
  - trip/src/App.tsx
  - trip/src/TripView.tsx
  - trip/src/install.test.ts
  - trip/src/install.tsx
  - trip/src/main.tsx
  - ".scratch/trip-map-pwa/issues/05-map-needs-signal-fallback.md"
---

## Decided
- The trip app loads the Google Maps script itself, before the vis.gl APIProvider mounts. The "Map needs signal" fallback can then remount the map once signal returns.

## Tried and ruled out
- Remounting APIProvider on the `online` event. vis.gl 1.10.2 remembers a failed script load for the life of the page, so a remounted provider never recovers without a full reload.

## Watch out
- vis.gl's channel and usage-attribution URL params are no longer sent. They are telemetry only.
- If the script fails while navigator.onLine is still true, the map waits for the next `online` event or a reload.
- Never let the service worker cache maps.googleapis.com or maps.gstatic.com. The Maps terms forbid it.

In the code: trip/src/TripMap.tsx (loadMaps, map slot), trip/src/online.tsx (useOnline), trip/e2e/map-offline.spec.ts; ticket .scratch/trip-map-pwa/issues/05-map-needs-signal-fallback.md
