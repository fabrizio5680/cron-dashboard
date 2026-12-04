---
title: "Interest Pictograms are drawn two ways: a CSS mask in chips and pills, an image on Google's map pin"
author: Fabrizio
date: 2026-12-04
branch: docs/trip-interest-pictograms
cost: { minutes: 1, tokens: 1524 }
id: l-4a9b2215
scope: repo
status: active
src: agent
touches:
  - trip/src/TripMap.tsx
  - trip/src/index.css
  - trip/src/interests/colour.ts
---

## Decided
- In chips, list rows, the Place card and the minutes pill, a Pictogram is a span whose background is the text colour, masked by the SVG. It follows whatever colour the surrounding style gives the mark, including the pill's swapped colours when a Place is within 15 minutes.
- On the plain map pin, Google's Pin can't take markup, so the Pictogram goes in as an SVG data URL through glyphSrc, with the fill baked in white.
- The marker key includes the Pictogram, because swapping a Pin's glyph text for a glyph image in place can leave the old glyph drawn.
- The hex value behind each colour name must keep the mark legible: change the colour map and the mark colour together.

## Watch out
- The e2e tests use the fake map, so the real Pin's glyphSrc image is never exercised there.
- An Interest that still holds an old hex value is drawn as that hex, so nothing breaks between the app deploy and the migration.

In the code: trip/src/interests/pictogram.tsx (Mark, pictogramUrl), trip/src/TripMap.tsx (Pin glyphSrc, marker key), trip/src/index.css .pictogram, trip/src/interests/colour.ts COLOURS and hexFor
