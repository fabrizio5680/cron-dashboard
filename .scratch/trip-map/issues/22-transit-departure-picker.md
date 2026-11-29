# 22: Transit departure picker

Status: ready-for-agent
Blocked by: 21
Spec: `.scratch/trip-map/spec.md`

**What to build:** when 🚆 Transit is active, its chip reads "🚆 Transit · Sat 20:00 ▾". Tapping it opens a picker with a Mon–Sun row, a time in 15-minute steps and Reset to default. The choice applies to every Stay and is saved on this device only (localStorage keyed by Trip ID). Closing the picker reruns only the transit matrix, memoised for the session by weekday and time. While it runs, old minutes stay greyed with a spinner; on failure they stay, with a "Transit times failed, retry" note. The Place card's transit column header shows the same time.

- [ ] Nothing about the departure is written to Firestore; Reset to default clears the saved value
- [ ] Recompute happens on close, not per keystroke; walk and cycle matrices don't rerun
- [ ] Returning to an earlier weekday and time uses the session memo without a new call
- [ ] e2e: change the time and assert only one transit matrix call (fake adapter counts calls), the labels update, and the failure path shows the retry note
