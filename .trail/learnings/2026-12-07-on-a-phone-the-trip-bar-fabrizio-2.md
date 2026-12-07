---
title: "On a phone the Trip bar is the sheet's band, and the travel mode joins it by styling only"
author: Fabrizio
date: 2026-12-07
branch: chore/trip-retro-guardrails
cost: { minutes: 20, tokens: 93024 }
id: l-0f06f317
scope: repo
status: active
replaces: l-272048c1
src: agent
touches:
  - trip/e2e/lists.spec.ts
  - trip/src/App.tsx
  - trip/src/TripView.tsx
  - trip/src/dates.test.ts
  - trip/src/dates.ts
  - trip/src/index.css
  - trip/src/trips.ts
  - ".scratch/trip-map/issues/29-phone-sheet-band.md"
  - trip/src/comparison/ComparisonPanel.tsx
  - DESIGN.md
---

## Decided
- On a phone the Trip bar is its own grid row between the map and the panel, so it never scrolls away. It holds the grip, the back link, the name with the dates and Members line, the menu, and at peek the score line.
- The Walk/Cycle/Transit row stays inside the Stay comparison, so the desktop markup is unchanged. Phone CSS makes it a sticky segmented control on the band, drawing the band and the wash with ::before and ::after.
- The Trip menu opens from the band upward at peek and downward at half, as the owner asked, not toward whichever side has more room (at half the two sides differ by only ~15px, so a room rule flips on other screens). TripView reads data-sheet, sets data-up, and fits max-height to that side, again on resize. The band's dates line has no year; the Trip list keeps it. The owner chose this over a menu fixed at the top of the screen, which sat far from its button.
- The map's Interest chips have 8px corners, not pills, because DESIGN.md "No pills" beats the prototype.

## Watch out
- The mode row joins the band only when the comparison is the panel's first child. With a notice above it, it falls back to a plain row.
- The departure ("· Wed 20:00") is hidden on unpicked segments. Without that, the three modes don't fit one row at 390px.
- "Minutes from …" sits at the safe area + 60px, which assumes one row of 44px chips.

In the code:
- trip/src/index.css phone block: `.mode-chips`, `.menu[data-up]`, `.map-interests`, `.trip-title small`
- trip/src/TripView.tsx: menuRef useLayoutEffect, `data-sheet` on `.trip`; trip/src/trips.ts `tripFacts`
