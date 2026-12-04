---
title: "The trip map's Trip view moves from the Google Maps look to a Munich 1972 Olympic pictogram look, with Google's basemap left as it is"
author: Fabrizio
date: 2026-12-04
branch: master
cost: { minutes: 1, tokens: 1951 }
id: l-f34334ac
scope: repo
status: active
src: agent
touches:
  - trip/src/index.css
  - trip/src/interests/colour.ts
  - trip/src/interests/colour.test.ts
  - trip/scripts/seed-amsterdam.mjs
  - ".scratch/trip-map/spec.md"
---

## Decided
- Trip view gets a new visual world modelled on Otl Aicher's 1972 Munich Olympics system: a pastel range, one grotesk typeface, a strict grid, and one pictogram plus one colour per Interest, used on the pin, the chip, the list row and the card.
- The owner's reason: the panels feel clunky. The redesign is also the chance to make the sheets lighter.
- The new world covers the app's own chrome only (pins, sheets, panels, type). Google's basemap, POI icons and transit layer stay exactly as Google draws them.
- Trip view is used on the phone first, in daylight; desktop is for planning.

## Tried and ruled out
- First hand, all re-rolled by the owner: risograph pocket city guide, Dutch NS station wayfinding, ticket wallet (Stays as coupons), midnight-blue reach diagram.
- Second hand, passed over: folded Falk-style city plan, departures gate board, Schiphol-style airport yellow.
- Google Maps played straight (the original look) was offered every round and never taken.

## Watch out
- An Interest's name is free text, so drawn pictograms can't be matched to names automatically. They need a fixed set a Member picks from and a field on Interest, with initials kept as the fallback.
- Interest colours are stored as hex values, so changing the palette needs old-to-new mapping when drawing, or a migration of stored values.
- Aicher's palette leaves out red, so errors and delete still need one error red outside the brand palette.
- The trip spec's line "looks like a real Google Map" contradicts this direction; update it when the redesign ships.

In the code: trip/src/index.css (Material tokens), trip/src/interests/colour.ts PALETTE and glyphFor, trip/src/interests/colour.test.ts, trip/scripts/seed-amsterdam.mjs, .scratch/trip-map/spec.md
