---
version: 1
slug: "trip-src-tripview-tsx"
primary_target: "trip/src/TripView.tsx"
related_targets: ["trip/src/index.css", "trip/src/interests/colour.ts"]
---

# Trip view

Mode: Operate. Seed key: 8be9b5f0 (re-roll 1, pick card chosen). Code-led. Phone first, desktop for planning.

Scope: everything TripView.tsx renders (column / bottom sheet, Stay comparison, Place and Stay lists, cards, pins, Interest chips, Trip menu sheets, offline banner, update toast). Google's basemap, POI icons and transit layer stay untouched. Interest pictograms are in scope (fixed set a Member picks; initials fallback).

## Direction contract

THESIS: Munich '72 pictogram system. An Interest is a pictogram plus a colour, and that pair is how every Place is found. Refuses the Google Maps clone (white Material sheets, blue pills, teardrop pins) and boxed, nested panels.

OWN-WORLD: White sheets, ink #10202e, Aicher light blue #9fd0f0 shell band, mid-tone Interest fields (green, orange, blue, teal, indigo) carrying white geometric pictograms on rounded squares, pastel tints of the same hues for rows and selection. One error red outside the palette. Archivo throughout, tabular figures for minutes and counts. The grid separates; no cards, no shadows beyond the sheet's lift.

STORY: Friends see which Stay has the most Places within 15 minutes by the mode they care about, pick it, and the map answers with minutes on every pin.

FIRST VIEWPORT: Phone: map fills the screen with Interest chips on top; bottom sheet at half height with the light-blue band (Trip name, menu, walk/bike/transit segmented control), then Stays ranked by reach count set large, then the Place list.

FORM: pick card (my rank 1 of 7), seed key 8be9b5f0.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
