# Design brief: Dashboard and Job page (from `/impeccable shape`, accepted 2026-11-06)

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
