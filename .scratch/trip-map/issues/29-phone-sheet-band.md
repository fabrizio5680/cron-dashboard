# 29: Phone Trip view: header in the sheet band, Interest chips on the map

Status: resolved
Blocked by: none
Design: `.impeccable/surfaces/trip-src-tripview-tsx.md` (FIRST VIEWPORT), `trip/DESIGN.md` (Known gaps), prototype https://claude.ai/artifact/WoQYTnvRCz7dxrjaxcLKji (Main)

**Why:** the Munich '72 restyle shipped with the phone's old layout. The finish review found that this breaks the contract's first viewport. The owner chose to ship the restyle first and do the layout as its own ticket (2026-12-04).

**Today (≤640px):** the Trip name, back link and Trip menu float as a sky bar over the top of the map (`.trip-bar`, absolute). The Walk/Cycle/Transit control and the Interest chips sit inside the bottom sheet.

**What to build (≤640px only; desktop unchanged):**
- The sheet's sky band carries the back link, the Trip name, the Trip menu and the Walk/Cycle/Transit control. The floating bar over the map goes away.
- At peek, the band shows the name and the peek line (selected Stay, reach count, mode). At half height it also shows the mode control.
- The Interest chips move to one horizontally scrolling row across the top of the map, under the safe area. Each chip is a 44px target. "Minutes from …" sits below that row.
- The Trip menu still opens and is keyboard reachable. Its popover must not clip inside the sheet.

**Out of scope:** the third sheet height (full). It is a separate decision.

**Done when:**
- e2e tests cover the new placement on a phone viewport: band contents at peek and half, chips on the map toggle an Interest, and the menu opens.
- The existing suites pass, with selectors updated where elements moved.
- Fresh real-Google captures at peek and half (see the learning on reviewing the trip map's look) match the prototype's Main board.
- `trip/DESIGN.md` Known gaps no longer lists this.

## Comments

2026-12-04, implemented. On a phone the bar (`.trip-bar`) is now the sheet's band in its own grid row: grip, back link, Trip name, Trip menu, and the peek line at peek. At half the Walk/Cycle/Transit chips, still in `ComparisonPanel`, continue the band by CSS (`.comparison > .chips:first-child`), so the desktop markup is unchanged. The Interest chips render in `.map-interests` over the map on a phone only. The Trip menu is `position: fixed` at the top right on a phone, so it shows whole at either height. e2e: three new phone tests in `trip/e2e/lists.spec.ts`. Real-Google captures at peek and half were checked against the Main board. Google's Route Matrix was busy during the capture, so the rows read "Times unavailable".

2026-12-07, owner follow-ups. The Trip menu opens from the band toward the side with more room, and scrolls inside that room on a short screen. On a phone the travel mode is a segmented control on a white wash, and the departure shows only while Transit is picked. The band shows the Trip's dates and Members under its name, through `tripFacts`, which the Trip list now shares. A fresh real-Google capture shows minutes and reach counts and matches the Main board.
