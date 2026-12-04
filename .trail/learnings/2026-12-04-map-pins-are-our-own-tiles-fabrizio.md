---
title: "Map pins are our own tiles, not Google's Pin, so the Munich look reaches the map"
author: Fabrizio
date: 2026-12-04
branch: feat/trip-munich-restyle
cost: { minutes: 25, tokens: 206681 }
id: l-66af7351
scope: repo
status: active
src: agent
touches:
  - ".scratch/trip-map/issues/28-interest-pictograms.md"
  - ".scratch/trip-map/spec.md"
  - firebase/test/trip.rules.test.js
  - firebase/trip.rules
  - trip/e2e/booked.spec.ts
  - trip/e2e/comparison.spec.ts
  - trip/e2e/gating.spec.ts
  - trip/e2e/here.spec.ts
  - trip/e2e/interests.spec.ts
  - trip/e2e/lists.spec.ts
---

## Decided
The trip map draws every pin (Places, Stays, the draft pin) as a custom rounded tile inside AdvancedMarker instead of Google's <Pin> teardrop. The Munich '72 signature is a Pictogram on a colour field, and a teardrop with a white glyph could not carry ink marks on bright fields or match the list rows and picker. Stays are a bed Pictogram on deep blue, not the 🛏 emoji; travel modes use drawn walk/bike/tram Pictograms.

## Tried and ruled out
- Keeping <Pin> with glyphSrc: the shape stays Google's and the mark colour is fixed per pin, so the bright palette lost contrast.
- A yellow within-15′ pill (as in the prototype): yellow is also an Interest colour, so a yellow Interest's near pill would vanish. Near pills are ink.

## Watch out
- Screenshot runs that start `vite preview` from a script: killing the npx PID leaves vite on port 4174, and the next e2e run fails with "127.0.0.1:4174 is already used". Kill the listener by port.

In the code:
- trip/src/TripMap.tsx pinStyle and .tile-pin; trip/src/index.css .tile-pin, .minutes-pin
- trip/src/interests/pictogram.tsx bed, bed-check, walk, bike, tram (reserved, not in PICTOGRAMS)
- trip/DESIGN.md
