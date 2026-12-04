---
target: trip map TripView.tsx run 5
total_score: 27
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 1
target_identity: "file:/home/ubuntu/git/cron-dashboard/.claude/worktrees/trip-design/trip/src/TripView.tsx"
target_fingerprint: "sha256:cb40f0a04353bb9b30759669077746a62e220e871ad9a881d978f71bbc0fbeff"
target_path: /home/ubuntu/git/cron-dashboard/.claude/worktrees/trip-design/trip/src/TripView.tsx
timestamp: 2026-12-02T10-35-51Z
slug: trip-src-tripview-tsx
---
Method: dual-agent (A: design review · B: detector + browser). Render: local emulators + real Google, build of master c35e4af.

## Design Health Score
| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | "no times" fixed; draft pin from a search pick is off-screen, chip reverts to "Minutes from…" while adding |
| 2 | Match System / Real World | 3 | Plain copy; ′ for minutes |
| 3 | User Control and Freedom | 3 | Undo on toggles, Cancel everywhere |
| 4 | Consistency and Standards | 3 | Stay form inline ragged labels vs Place form stacked |
| 5 | Error Prevention | 3 | 5 look-alike search hits, no map preview before Save |
| 6 | Recognition Rather Than Recall | 3 | Pins, list, card table agree |
| 7 | Flexibility and Efficiency | 2 | No find-by-name; Find Stays round trip restarts position-first |
| 8 | Aesthetic and Minimalist Design | 2 | Google POIs compete with trip pins; no quiet map |
| 9 | Error Recovery | 3 | Retry, "Not saved… Try again.", forms keep input |
| 10 | Help and Documentation | 2 | "—" unexplained; beta note always on |
| **Total** | | **27/40** | **Acceptable** |

## Priority Issues
1. [P1] Draft pin out of view: setDraft never calls setFocus (TripView.tsx:386/402); search pick leaves map where it was (verified desk-7: Anne Frank House draft off-screen). Phone tap draft slides under bar when sheet grows. Fix: focus on draft, offset above sheet, keep tap chip as "New Place here — drag to move". /impeccable clarify
2. [P2] Basemap drowns pins: clickableIcons on (TripMap.tsx:49), VITE_MAP_ID_QUIET unset. Fix: create quiet Map ID, default quiet, clickableIcons off. /impeccable quieter
3. [P2] Find Stays round trip breaks: return path is Add Stay → position → paste link; starting Place forgotten. Fix: link-first Add Stay, near = last Place; demote Find Stays once booked. /impeccable distill
4. [P2] Forms inconsistent and long on phone: Rating always shown, Save below half sheet. Fix: one stacked layout, "Add rating" disclosure, sticky Save. /impeccable layout
5. [P3] Screen reader: .list-head aria-hidden (PlacesPanel.tsx:218), glyph letter read aloud, ′ read "prime", 11px text (index.css:609,700). /impeccable audit

## Detector
CLI: 1 finding, overused-font Roboto index.css:19 (deliberate Google match). Browser: Google attribution 10px (false positive), clipped-overflow on card (expected scroll container). New: card links Airbnb 56x16, Booking.com 96x16, Google Maps 146x16 — text-height tap targets. Contrast all pass (min 5.02).

## Persona red flags
Sam (screen reader): 22+ row stops, no skip/find; "C Grey Area", "11 prime"; hidden headers. Casey (phone): Trip menu top-right, Save cut off, draft hides under bar, 16px links. Riley: duplicate search hits, Find Stays after booking.

## Questions
- Once booked, should Find Stays and Not-booked go away?
- Should Add Stay start from a pasted link?
- Search hits as numbered map pins?
