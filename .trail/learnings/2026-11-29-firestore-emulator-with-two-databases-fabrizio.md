---
title: Firestore emulator with two databases
author: Fabrizio
date: 2026-11-29
branch: trip/15-skeleton
cost: { minutes: 22, tokens: 66209 }
id: l-62f3e34b
scope: repo
status: active
src: agent
touches:
  - firebase.json
  - web/playwright.config.ts
---

With two entries in firebase.json's firestore array (default + trip-map), the Firestore emulator (CLI 15.33) loads NO rules and allows all reads and writes on every database; an anonymous REST read of a missing doc returns 404 instead of 403. Rules are therefore loaded per database in Playwright globalSetup (web/e2e/global-setup.ts for (default), trip/e2e/emulator.ts loadTripRules for trip-map) via PUT /emulator/v1/projects/<p>/databases/<db>:securityRules, and each setup fails if an anonymous read is not 403. The rules tests are unaffected because initializeTestEnvironment PUTs its own rules; trip rules run there under project demo-trip-map because rules-unit-testing only addresses (default). Separately, web e2e spec files raced on the shared emulator DB in parallel workers (data.spec saw dashboard.spec's jobs), failing even before this change; workers: 1 fixes it.
