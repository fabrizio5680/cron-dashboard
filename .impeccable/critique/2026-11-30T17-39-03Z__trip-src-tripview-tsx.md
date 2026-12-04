---
target: trip planner
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/home/ubuntu/git/cron-dashboard/.claude/worktrees/trip-design/trip/src/TripView.tsx"
target_fingerprint: "sha256:dc21d281c08fcff5a5b1ad30a7c8da53da0903a9556eb297c5ca7cb2c5c5c4ac"
target_path: /home/ubuntu/git/cron-dashboard/.claude/worktrees/trip-design/trip/src/TripView.tsx
timestamp: 2026-11-30T17-39-03Z
slug: trip-src-tripview-tsx
---
# Trip map critique, run 2 (trip/design-pass ec86470)

Heuristics 25/40 (was 21): status 3, real-world 3, control 3, consistency 2, error prevention 3, recognition 2, flexibility 2, aesthetic 3, recovery 2, help 2.
Cognitive load: 4 failures (card hierarchy, stacked menu+card+confirm, >4 card actions, 15′ score vs 10/20/30 bar).

Detector: Roboto (intentional); 10px initials in .minutes-pin b (index.css); 11.67px .place-card small; Google attribution hits are false positives.

Priority issues:
1. [P1] Not-booked Stay pins render blank white: hollow pin uses white glyph on white (TripMap.tsx Pin glyphColor). Selected Stay unmarked on map.
2. [P1] Place card puts four admin actions and "Added by" above the minutes table; on phone the table falls below the fold.
3. [P1] Missing minutes: blank = not computed, "—" = no route, unexplained; whole empty Cycle column on phone.
4. [P2] Score counts within 15′ but bar splits 10/20/30; legend far from bars.
5. [P2] Map-less screens: no Roboto webfont (Arial fallback), Members unstyled, sign-in doesn't name the Trip.
