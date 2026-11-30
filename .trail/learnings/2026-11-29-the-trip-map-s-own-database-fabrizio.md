---
title: "The trip map's own database lives in the Netherlands region, and its Google APIs have tight daily caps"
author: Fabrizio
date: 2026-11-29
branch: feat/trip-map
cost: { minutes: 1, tokens: 1327 }
id: l-c7bea57c
scope: repo
status: active
src: agent
touches:
  - firebase.json
  - firebase/trip.rules
  - trip/src/google/live.ts
---

## Decided
- The prod Firestore database for the trip map is created in europe-west4 (single region, Netherlands), chosen by the owner on 2026-11-29. A database's location can't be changed after creation, so this is permanent unless the database is recreated.
- Daily caps on the Google key's APIs are tight: Maps JavaScript 500 map loads, Places (New) 500 requests, Routes 2,000 route matrix elements. Where an API only offers a per-minute quota, cap that one instead.

## Tried and ruled out
- eur3 (EU multi-region): more availability than a trip planner for a few friends needs, at a higher price.
- us-east1 (same as the dashboard's database): far from the Members and the Amsterdam trip.
- Caps five times higher: not needed, since a full recompute is about 160 Routes elements against 10,000 free a month.

## Watch out
- The dashboard's (default) database is in us-east1. The two databases are in different regions on purpose.

In the code:
- `firebase.json` (the `firestore` array entry for database `trip-map`), `firebase/trip.rules`, `trip/src/google/live.ts` (the calls the caps limit).
- Created with `gcloud firestore databases create --database=trip-map --location=europe-west4 --project=cron-dashboard-fb5680`.
