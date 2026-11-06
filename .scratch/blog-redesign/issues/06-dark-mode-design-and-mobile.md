# 06: Dark-mode design and mobile

**What to build:** The Dashboard and Job page get a deliberate dark-mode design, with direction set together with the owner through `/impeccable`. On phones, the history sidebar moves into a drawer behind a "History" button and the Job menu collapses. See `../design-brief.md` (accepted direction), `../spec.md` (Web) and `../brief.md`. Build via `/impeccable` new-work section 5 onward (direction contract, code-led build, DESIGN.md at finish).

**Blocked by:** 03, 04, 05

**Rebuilt 2026-11-06:** observatory night log (`../mock-observatory.html`) replaces the reading-room build; the Dashboard 7-day row reads `recentPosts` from `web/src/blog/data.ts`. On phones the log moves into a drawer behind a "Log" button.

**Status:** resolved

- [x] Design direction agreed with the owner via `/impeccable` (design-brief.md)
- [x] Dashboard, Job page, markdown output, `<pre>` output and states (empty, unknown, loading) styled in dark mode
- [x] Mobile: History drawer and compact Job menu work
- [x] Owner approves the look by eye (observatory, 2026-11-06)
- [x] `scripts/check.sh --full` passes
