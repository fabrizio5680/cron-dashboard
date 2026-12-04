---
target: Add Place / Add Stay forms
total_score: 20
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 3
target_identity: "file:/home/ubuntu/git/cron-dashboard/.claude/worktrees/trip-design/trip/src/places/PlacesPanel.tsx"
target_fingerprint: "sha256:f232199dc15e98d442c1c2fa77351dbf824ccec90f5350f7c9d67bf0d8e54b29"
target_path: /home/ubuntu/git/cron-dashboard/.claude/worktrees/trip-design/trip/src/places/PlacesPanel.tsx
timestamp: 2026-12-02T15-42-28Z
slug: trip-src-places-placespanel-tsx
---
Method: dual-agent (A: design review · B: detector + measurements). Scope: Add Place / Add Stay (PickPosition, PlaceForm, StayForm) and their Edit forms, master 45198f7, emulator + fake-Google build.

| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 2 | A pasted link silently fills dates/guests |
| 2 | Match System / Real World | 2 | "New Place from your tap" names the mechanism, not the place |
| 3 | User Control and Freedom | 3 | Cancel everywhere; desktop edit stacks an extra Close |
| 4 | Consistency and Standards | 1 | Search inline on Add Place, stacked and broken on Add Stay; Save styled as Cancel |
| 5 | Error Prevention | 2 | Required fields unmarked; check-out not bound to check-in |
| 6 | Recognition Rather Than Recall | 3 | |
| 7 | Flexibility and Efficiency | 2 | No autocomplete/inputmode |
| 8 | Aesthetic and Minimalist Design | 2 | Default HTML: groove fieldset, bold 14px title, one undifferentiated column |
| 9 | Error Recovery | 1 | Native bubbles; Stay date error far from its field and hidden under the phone sheet |
| 10 | Help and Documentation | 2 | Instructions live in a legend |
| **Total** | | **20/40** | **Acceptable** |

Specificity: default HTML in Google colours. Detector: 0 CLI findings; page-level Roboto and 8px monotonous spacing banners.

Priority issues
- [P0] Add Stay step 1 broken: .item-form label rule hits PickPosition; search input 182px, Search pill wraps below. Own .search-row, one Maps-style search field in both flows.
- [P1] No primary action: Save is an outline pill like Cancel. Filled Save, text Cancel, merge desktop Close.
- [P1] Errors: native bubbles, role=alert above actions, no aria-invalid/describedby; phone date error invisible. noValidate + inline field errors, focus first invalid.
- [P1] One control metric: inputs 34, select/date 36, buttons 32/44; phone inputs 14px (iOS zoom). 40px fields (48 phone, 16px text), 12px/500 ink-2 labels, 16px field rhythm.
- [P2] Rating fieldset: groove border, x=30 jog, columns 150 vs 162, Source clipped, last row under sticky actions on phone. Hairline subsection, equal columns.
- [P2] Header: bold 14px strong title; name the subject, show provenance (Google address / dropped pin; parsed link facts for Stays).
- [P2] Edit Place on phone is 184px wide (bare form not .place-card).

Persona red flags: Jordan can't tell required fields, "Choose…" reads as a value; Sam gets native bubbles and a title that isn't a heading; Casey taps 34px fields under 44px buttons, Save beside Cancel, invisible error.

Questions: Why does a Google-matched Place show none of Google's data? Should Interest be chips? Should a parsed link become a confirmation card?
