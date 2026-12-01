---
title: "A map marker that changes from a plain pin to the minutes pill must be remounted, or the old pin stays drawn under it"
author: Fabrizio
date: 2026-11-30
branch: trip/design-pass
cost: { minutes: 29, tokens: 96528 }
id: l-68607243
scope: repo
status: active
src: agent
touches:
  - trip/e2e/booked.spec.ts
  - trip/e2e/comparison.spec.ts
  - trip/e2e/lists.spec.ts
  - trip/e2e/members.spec.ts
  - trip/e2e/places.spec.ts
  - trip/e2e/stays.spec.ts
  - trip/e2e/trips.spec.ts
  - trip/src/App.tsx
  - trip/src/DeleteButton.tsx
  - trip/src/TripMap.tsx
---

## Decided
Each Place marker's key includes which form it has (plain pin or minutes pill). A Place starts as a plain pin, before its minutes arrive, and becomes a pill once they do. Swapping the content inside the same marker left the old pin's glyph on the map, so every Place showed twice.

## Watch out
- This shows up only when the minutes arrive after the first render, which depends on timing. One capture looked clean and the next didn't. The fake map used by e2e can't show it, so check it on the real map.
- A not-booked Stay's hollow pin needs a coloured glyph: white on white hid the bed.

In the code:
- TripMap.tsx: `key={`${p.id}:${resets[p.id] ?? 0}:${p.label ? "pill" : "pin"}`}`; hollow `<Pin glyphColor={p.color}>`.
