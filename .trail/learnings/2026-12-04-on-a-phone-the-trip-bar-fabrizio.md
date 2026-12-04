---
title: "On a phone the Trip bar is the sheet's band, and the travel mode joins it by styling only"
author: Fabrizio
date: 2026-12-04
branch: chore/trip-retro-guardrails
cost: { minutes: 17, tokens: 162609 }
id: l-a641c73e
scope: repo
status: active
src: agent
touches:
  - ".scratch/trip-map/issues/29-phone-sheet-band.md"
  - trip/DESIGN.md
  - trip/e2e/lists.spec.ts
  - trip/src/TripView.tsx
  - trip/src/comparison/ComparisonPanel.tsx
  - trip/src/index.css
  - DESIGN.md
---

## Decided
- On a phone the Trip bar sits in its own grid row between the map and the sheet's panel and acts as the band: grip, back link, name, menu, peek line. The panel below is the only part that scrolls, so the band never scrolls away.
- The Walk/Cycle/Transit row stays inside the Stay comparison, so the desktop markup is unchanged. On a phone, CSS gives it the band colour, pulls it up into the band and makes it sticky.
- On a phone the Trip menu is fixed at the top right of the screen. Opening it down from the button doesn't fit at peek, and opening it up doesn't fit at half.
- The map's Interest chips use the shared chip look with an 8px radius. DESIGN.md says "No pills", and that wins over the prototype's pill chips.

## Tried and ruled out
- Leaving the bar inside the scrolling panel: it scrolls away, and the card's sticky heading collides with it.

## Watch out
- The mode row joins the band only when the comparison is the panel's first child. A notice above it turns it back into a plain row. That is deliberate, because the negative top margin would otherwise cover the notice.
- The "Minutes from …" chip uses a fixed top offset of safe area + 60px, so it relies on the chip row staying one line (nowrap) and 44px tall.

In the code:
- trip/src/index.css phone block: `.trip-bar` grid-row 2, `.trip-panel > .comparison:first-child > .mode-chips`, `.menu` position fixed, `.map-interests`
- trip/src/TripView.tsx: `data-sheet` on `.trip`, SheetHandle and peek line inside the header, chips in `.map-interests` when `phone`
