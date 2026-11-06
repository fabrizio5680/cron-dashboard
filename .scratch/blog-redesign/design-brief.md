# Design brief: Dashboard and Job page

**SUPERSEDED 2026-11-06:** the owner re-rolled and accepted the **observatory night log** (seed 05629beb). Reference mock: `mock-observatory.html` (also published privately as a claude.ai artifact). The reading-room build (commit 1feaeb5) is replaced. Observatory summary:
- Palette: near-black navy ground, chalk ink, red-flashlight torch accent for selection/annotation only. Status by mark size and form: fail = large red ring, warning = amber ring, success = small chalk dot, stale = dashed ring, no run = faint point.
- Type: Geist UI, Geist Mono for figures/labels, Source Serif 4 for reports (68ch).
- Dashboard: 7-day chart, one row per Job, grouped "Needs attention" (fail, warning, stale; tall rows) then "Healthy" (compact rows); each day shows that day's Run mark; latest title/time on the right; legend below. Mobile: rows stack, marks strip under the name.
- Job page: Job strip with marks on top; left ruled log (time, mark, title; selected = torch inset); open entry with status/time/duration strip then the report. Mobile: log in a drawer behind a "Log" button.
- Hairline seams, no shadows, no stars or decoration. No issue numbers (no data).

---

Previous (reading room, from `/impeccable shape`):

Seed key: c7694423 (operate). Code-led build. Product truth: `PRODUCT.md`.

1. **Job and audience:** the owner, alone. Dashboard = Operate (glance: what failed or went Stale). Job page = Read (a long LLM report).
2. **Outcome:** trouble visible without reading; any report one click away and comfortable to read at length.
3. **Direction: night periodicals reading room.** A Job is a periodical; a Post is an issue. The Dashboard is the rack; the Job page is the reading desk.
   - Palette: deep, desaturated bookcloth-green ground, bone ink. Status pigments: slate = success (quiet), brass = warning, oxblood = fail. Healthy recedes; only trouble draws the eye.
   - Type: sturdy grotesk for mastheads/spines; a readable text face for reports at 66–72ch with generous leading; tabular figures for issue numbers, times and durations.
   - Status by form, not only hue (readable in greyscale): fail = solid notch in the spine; warning = outlined notch; Stale = faded spine + struck date.
4. **Dashboard (rack):** order fail, warning, Stale, healthy; newest first within each group. Trouble titles tall (last title, time); healthy titles a compact row of spines (name, time). All healthy = one calm row plus "N healthy".
5. **Job page (desk):** masthead with issue number, Status, time, duration. Report in a centred measure with full heading/list/table/code styling; links underlined bone, brass on hover. Back-issue stack in the sidebar (issue number, date, notch), "Load more" at its foot; selected issue marked.
6. **Mobile:** back-issue stack becomes a "Back issues" drawer; the Job menu becomes a horizontal scroll of spines.
7. **States:** empty Job, unknown Job/Post, loading, and the `<pre>` script-output plate all styled in the same world.
8. **Anti-goals:** generic SaaS admin cards, neon hacker, busy chrome (charts, badges), hard-to-read reports. No texture, fake paper or ornament: the theme lives in structure and type only.
9. **Runners-up kept:** status-by-form from the spectrogram rail and the centre-rail reference page. Declined: gate board (weak for reading), metro tiles, zoo map, Crouwel grid.
