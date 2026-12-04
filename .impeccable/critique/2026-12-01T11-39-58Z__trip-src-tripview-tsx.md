---
target: trip map (live, master c092287)
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/home/ubuntu/git/cron-dashboard/.claude/worktrees/trip-design/trip/src/TripView.tsx"
target_fingerprint: "sha256:cb40f0a04353bb9b30759669077746a62e220e871ad9a881d978f71bbc0fbeff"
target_path: /home/ubuntu/git/cron-dashboard/.claude/worktrees/trip-design/trip/src/TripView.tsx
timestamp: 2026-12-01T11-39-58Z
slug: trip-src-tripview-tsx
---
# Trip map critique, run 3 (master c092287, as deployed)

Method: dual-agent (A: design review · B: detector + browser). Rendered on emulators with real Google, desktop 1440x900 and phone 390x844.

Heuristics 25/40 (unchanged from run 2): status 3, real-world 3, control 2, consistency 3, error prevention 2, recognition 3, flexibility 2, aesthetic 2, recovery 3, help 2.
Cognitive load: 3 failures. Minimal choices (10 controls before the first Place row; Stay card 7 options; Place card 5 actions), grouping (Add Place/Add Stay in the Interest block), map hierarchy.

Run 2 issues now fixed: Stay pins visible, Place card answer-first, gaps explained, 15' bar matches the count, Roboto on map-less screens.

Detector: 1 real finding, overused-font Roboto at trip/src/index.css:19 (intentional Google chrome). 4 tiny-text hits are inside Google Maps' DOM (attribution, Terms, keyboard shortcuts): false positives.

Priority issues:
1. [P1] Trip pins drown in the Google basemap: POI and transit badges share the pins' look; unbooked Stays (hollow grey, 0.75) nearly vanish; labels collide near Centraal. Fix: map style on mapId (TripMap.tsx:38) muting POI/transit, clickableIcons false (TripMap.tsx:42), stronger unbooked Stay pin. /impeccable quieter
2. [P1] PlaceForm Rating fieldset broken: inline labels wrap so "Reviews" sits by the Score input and "Taken" by the Source input; placeholder "Google via Wanderlog" lands in the wrong box visually. Fix: stack labels above inputs, collapse Rating behind "Add rating". /impeccable layout
3. [P2] Choosing a Stay or Place zooms to street level and the other Places leave the screen, losing the comparison. Fix: on Stay choice fit bounds to the Stay plus its within-15' Places. /impeccable adapt
4. [P2] Booked and Approximate checkboxes on the Stay card write shared state on one tap, no undo. Fix: "Mark booked" button plus Undo in the notice. /impeccable harden
5. [P3] Add mode gives no cue on the map; the chip still says "Minutes from...". Fix: chip text "Tap the map where the Place is", crosshair cursor. /impeccable clarify

Persona red flags:
- Alex: Escape closes only the Trip menu; no find-a-Place-by-name; one 8-field form per Place.
- Sam: .list-head is aria-hidden so rows read "C Grey Area 7' 4.6" without column meaning; glyph letter read aloud; ' read as "prime"; 11-12px meta text.
- Casey: Trip menu top-right out of thumb reach; at half height the Place list starts below the fold.

Minor: "Best placed" can be an approximate (±400 m) Stay with no caveat; bar legend detached from the bars; beta note always shown at 11px; "Added by" shows an email local-part; Delete floats far right on cards.

Not verified: phone map-tap to Place form (likely Playwright touch artifact), keyboard access to markers, touch drag on pins, Add Stay, Members/Interests panels.

Questions: would a 15' walk ring around the selected Stay say more than 22 labels? Once a Stay is booked, should the panel shrink to it and the list become "what's near me"? Does the desktop Place list earn 60% of the column when pins carry the minutes?
