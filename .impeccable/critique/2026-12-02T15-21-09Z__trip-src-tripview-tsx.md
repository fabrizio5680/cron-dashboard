---
target: trip map (TripView.tsx) run 7
total_score: 29
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/home/ubuntu/git/cron-dashboard/.claude/worktrees/trip-design/trip/src/TripView.tsx"
target_fingerprint: "sha256:cb40f0a04353bb9b30759669077746a62e220e871ad9a881d978f71bbc0fbeff"
target_path: /home/ubuntu/git/cron-dashboard/.claude/worktrees/trip-design/trip/src/TripView.tsx
timestamp: 2026-12-02T15-21-09Z
slug: trip-src-tripview-tsx
---
Method: dual-agent (A: design review · B: detector + browser evidence). Master 53369ff, emulators + real Google, 22 Places locked, device location faked at Leidseplein.

| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 2 | A Routes 429 shows as "No walking times from Google" on every Stay; partial results understate scores with no caveat |
| 2 | Match System / Real World | 4 | Plain language throughout; "Untick to move the pin…" lands |
| 3 | User Control and Freedom | 3 | Lock Undo works |
| 4 | Consistency and Standards | 3 | Location pin is a stock blue teardrop unlike every other pin |
| 5 | Error Prevention | 3 | Lock + hint, Google matches start locked, Delete confirms |
| 6 | Recognition Rather Than Recall | 3 | "Minutes from Your location" chip names the origin; hidden while a card is open |
| 7 | Flexibility and Efficiency | 2 | No shortcuts, no bulk lock |
| 8 | Aesthetic and Minimalist Design | 3 | Calm; quota error stacks three "Retry" lines on a card |
| 9 | Error Recovery | 3 | Blocked-location notice is clear and turns the toggle off |
| 10 | Help and Documentation | 3 | Inline hints well placed |
| **Total** | | **29/40** | **Good** |

Design specificity: specific. Stay score rows, glyph+minutes pins, folded Not booked summary are this product's own. Generic seams: search hits as centred pills, location pin. Detector: 1 CLI finding (overused-font Roboto, index.css:31, deliberate). Browser: Google attribution text, InfoWindow clipping, em-dash count from "—" no-route data: all false positives.

Priority issues
- [P1] Errors masquerade as data: noTimes() in ComparisonPanel ignores matrix.error, so a quota failure reads as a badly placed Stay. /impeccable harden
- [P1] My location framing: first fix centres at zoom 16, so the booked Stay and nearby Places leave the frame. Frame like a Stay (here + Places within 15′). /impeccable layout
- [P2] Location pin unrecognisable: blue teardrop with "●" reads as a Google POI. Use a blue dot with halo, token colour. /impeccable polish
- [P2] Phone card opens mid-scroll: sticky name sits over a clipped minutes table header. Reset the sheet's scroll on open. /impeccable polish
- [P3] Search hits are centred wrapping pills; make them left-aligned full-width rows. /impeccable layout

Persona red flags
- Alex: no shortcuts for modes or My location; long tab run through Stay rows.
- Sam: three identical "Retry" names; Your location row name repeats its score via the bar label; location error announced far from the button.
- Casey: Undo is a small inline link above Edit; Trip menu top-right (known).

Minor: My location's "on" fill is subtle; it takes the first tinted row above the booked Stay; Find a Place empty state still shows sort chips; peek "no times" has no retry; HERE_KEY stays "on" so geolocation starts on load without a fresh press; any transient POSITION_UNAVAILABLE turns the feature off.

Questions: Once booked, should My location compare against the booked Stay rather than stand as another origin? Should scores hide while data is partial? Does Place names earn a permanent map button?
