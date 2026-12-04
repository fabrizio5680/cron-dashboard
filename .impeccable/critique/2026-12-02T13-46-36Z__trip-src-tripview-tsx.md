---
target: trip map (TripView.tsx) run 6
total_score: 27
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/home/ubuntu/git/cron-dashboard/.claude/worktrees/trip-design/trip/src/TripView.tsx"
target_fingerprint: "sha256:cb40f0a04353bb9b30759669077746a62e220e871ad9a881d978f71bbc0fbeff"
target_path: /home/ubuntu/git/cron-dashboard/.claude/worktrees/trip-design/trip/src/TripView.tsx
timestamp: 2026-12-02T13-46-36Z
slug: trip-src-tripview-tsx
---
Method: dual-agent (A: design review · B: detector + browser evidence). Deployed master 76449fc, rendered on emulators + real Google, 22 Places pin-locked like prod.

| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | Selected Stay (drives chip, Min column, pin labels) can differ from the lead card; it hides inside collapsed "Not booked" |
| 2 | Match System / Real World | 3 | "Pin locked" reads clearly; ′ minute glyph is typographic jargon |
| 3 | User Control and Freedom | 3 | Place "Pin locked" saves silently; Stay toggles get Undo notice |
| 4 | Consistency and Standards | 2 | Place vs Stay lock differ (notice/undo); "Place names" off-state is a strikethrough that reads disabled |
| 5 | Error Prevention | 3 | Lock hides Move pin / Change place and rules hold position |
| 6 | Recognition Rather Than Recall | 3 | Locked card never says how to move the pin; buttons just vanish |
| 7 | Flexibility and Efficiency | 2 | No find-by-name over 22 Places; no shortcuts; no bulk lock |
| 8 | Aesthetic and Minimalist Design | 3 | Quiet map is a real gain; beta note always on |
| 9 | Error Recovery | 3 | Plain role=alert text with retry; "Google answered 429" leaks a code |
| 10 | Help and Documentation | 2 | No hint for lock, toggle state, or Add a Rating disclosure |
| **Total** | | **27/40** | **Acceptable** |

Design specificity: authored. Minutes-first pins ("C 13′"), "6 of 22 within 15′ · median 19′" lead card and the Stay × mode minutes table are this product's own. Forms and Trip menu stay generic. Detector: 1 CLI finding, overused-font Roboto at trip/src/index.css:19 (true match, deliberate Google-Maps-native choice). Browser overlay: only Google attribution 10px text and InfoWindow clipping, both outside app code.

Priority issues
- [P1] Selected Stay hidden and mismatched with lead card. Fix: lead card follows the selected Stay (Booked as badge), or open "Not booked" and highlight the selected row. /impeccable layout
- [P1] Locked card gives no route to move the pin. Fix: hint "Unlock to move or re-match this pin" under the toggle; same "Pin locked. Undo" notice as Stays. /impeccable clarify
- [P2] "Place names" off state is a strikethrough. Fix: aria-pressed switch style or "Place names: off" label. /impeccable polish
- [P2] Screen reader debt still open: .list-head aria-hidden, glyph letters read aloud, ′ read as "prime" (incl. ComparisonPanel:99 aria-label), 11px .beta and pin glyph. /impeccable harden
- [P3] No find-by-name for 22+ Places; Find Stays still on every Place card after a Stay is booked (TripView.tsx:245). /impeccable distill

Persona red flags
- Alex: no filter, no shortcuts, locking 22 Places is 22 card trips.
- Sam: unnamed Min/★ columns, rows read "C The Plug Utopia 10′ 4.4", silent removal of Move pin.
- Casey: Trip menu (with Delete Trip) top-right; Delete inline with Edit at right edge; 16px text links.

Minor: Add a Rating has no disclosure icon; desktop InfoWindow clipped at top in headless (verify in real browser); phone card title scrolls away; Interest select with 2 options could be chips.

Questions: Should the map ever measure from a Stay the panel isn't showing? Should matched pins be locked by default? With 22 Places, is the minutes table the real product?
