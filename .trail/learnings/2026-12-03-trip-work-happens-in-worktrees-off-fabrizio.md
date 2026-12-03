---
title: "Trip work happens in worktrees off origin/master; the main checkout can be days stale, and parallel e2e runs collide"
author: Fabrizio
date: 2026-12-03
branch: docs/trip-map-pwa
cost: { minutes: 20, tokens: 95650 }
id: l-102523e9
scope: repo
status: active
src: agent
touches:
  - ".scratch/trip-map-pwa/issues/01-installable-shell-and-update-toast.md"
  - ".scratch/trip-map-pwa/issues/02-app-icon.md"
  - ".scratch/trip-map-pwa/issues/03-offline-cache-banner-and-unsynced-marks.md"
  - ".scratch/trip-map-pwa/issues/04-needs-signal-gating.md"
  - ".scratch/trip-map-pwa/issues/05-map-needs-signal-fallback.md"
  - ".scratch/trip-map-pwa/issues/06-preload-current-and-upcoming-trips.md"
  - ".scratch/trip-map-pwa/issues/07-sign-in-when-installed.md"
  - ".scratch/trip-map-pwa/issues/08-install-app-item.md"
  - ".scratch/trip-map-pwa/issues/09-deploy-and-phone-checks.md"
  - ".scratch/trip-map-pwa/spec.md"
---

## Decided
- Trip-map work is built in worktrees under .claude/worktrees/, branched from origin/master. Deploys go out from master.
- Parallel implementers run the trip e2e suite one at a time, behind a lock file.

## Tried and ruled out
- Planning from the main checkout. On 2026-12-02 it sat on an old docs branch with no trip/ code at all. A whole PWA research and grilling pass was aimed at the dashboard before anyone noticed.

## Watch out
- Before scoping trip work, check `git log -1 origin/master` against HEAD. Trip is a separate Vite app in trip/, with its own hosting target, `trip`.
- A fresh worktree has no node_modules, so the pre-commit check fails on the web typecheck. Run npm ci in web, trip, agent and firebase first.
- The emulators (8188, 9399) and vite preview (4174) use fixed ports that every worktree shares.

In the code: trip/playwright.config.ts (port 4174, workers 1), firebase.json emulators, scripts/check.sh; lock: flock /tmp/claude-1001/trip-pwa-e2e.lock npm run test:e2e:emulators --prefix trip
