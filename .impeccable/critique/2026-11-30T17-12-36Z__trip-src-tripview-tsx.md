---
target: trip planner
total_score: 21
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 4
target_identity: "file:/home/ubuntu/git/cron-dashboard/.claude/worktrees/trip-integration/trip/src/TripView.tsx"
target_fingerprint: "sha256:f1fe2f5662a1739b59ef83f8bfef87f30af94496c2adf79934e494d8efbb8283"
target_path: /home/ubuntu/git/cron-dashboard/.claude/worktrees/trip-integration/trip/src/TripView.tsx
timestamp: 2026-11-30T17-12-36Z
slug: trip-src-tripview-tsx
---
# Trip map critique (build b9f84bb, emulator data: 22 Places, 4 Stays, Canal house booked)

Heuristics 21/40: status 2, real-world 3, control 2, consistency 2, error prevention 3, recognition 2, flexibility 2, aesthetic 2, recovery 2, help 1.
Cognitive load: 4 failures (hierarchy, >4 choices on Place card and Trip menu, working memory for anonymous labels, phone disclosure).

Specificity: the map and comparison model are authored for this trip. The chrome is unstyled browser defaults (sign-in, trip list, buttons, links).

Detector: overused-font Roboto (index.css:3, intentional Google match); low-contrast "✓ Booked" #188038 on #e8f0fe 4.4:1 (index.css:288-290); 10px hits all inside .gm-style (false positives).

Priority issues:
1. [P1] Best Stay not answerable at a glance; a better-placed unbooked Stay is collapsed and greyed (#80868b ~3.6:1). Fix: big "13/22 ≤15′" per row, bar legend, "Best placed" tag, summary on Not booked.
2. [P1] Minutes labels collide (separate AdvancedMarkers, TripMap.tsx:60-66) and don't say which Stay/mode. Fix: minutes inside pin glyph or one combined marker, collisionBehavior, ≤15′ emphasis, map chip "Minutes from X · mode".
3. [P1] Phone: peek shows Add Place/Add Stay, comparison behind 4px tap-only handle; ~22px buttons. Fix: peek = selected Stay summary + mode chips, draggable 44px handle, 44px buttons.
4. [P1/P2] null minutes render "—" and count as 0/22: missing data reads as a bad Stay. Fix: explicit "No transit data for Sat 20:00" state.
5. [P2] Unfinished chrome: native buttons, chips at opacity 0.5 look disabled, sub-panels lack Back, Delete beside Edit, Delete Trip beside Sign out, bare sign-in/trip list. Also unbooked Stay pins look like Google POIs.
