---
title: "The trip map's card listens for the info window's close-click only, because its general close event also fires when the card moves to another pin"
author: Fabrizio
date: 2026-11-30
branch: trip/design-pass
cost: { minutes: 19, tokens: 190881 }
id: l-7581ee27
scope: repo
status: active
src: agent
touches:
  - trip/src/TripMap.tsx
  - trip/src/TripView.tsx
  - firebase/test/trip.rules.test.js
  - firebase/trip.rules
  - trip/e2e/trips.spec.ts
  - trip/src/TripForm.tsx
  - trip/e2e/interests.spec.ts
  - trip/src/App.tsx
  - ".scratch/trip-map/spec.md"
  - trip/e2e/transit.spec.ts
---

## Decided
The trip map closes its Place/Stay card only on the info window's ✕ (close-click). The general close event also fires when the same info window is moved to another pin, so going straight from a Stay card to a Place row dropped the new card: the open pin was cleared right after it was set.

## Decided
On a phone the card goes at the top of the bottom sheet, not in Google's info window: a tall info window grew upward under the floating top bar and couldn't be read. This is how Google Maps itself does it.

## Watch out
- Both behaviours have e2e cover only with the fake map (lists.spec mobile), which has no info window. Check the desktop path against the real map: open a Stay row, then a Place row; the Place card must show.

In the code:
- TripMap.tsx: `<InfoWindow ... onCloseClick={card.onClose}>` (was `onClose`).
- TripView.tsx: `usePhone()`; `card={phone ? undefined : card}`; `.sheet-card` in the panel.
