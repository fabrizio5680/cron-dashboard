# 03: Job page

**What to build:** `/job/?j=<slug>&p=<timestamp>` shows one Job: a Job menu (ordered by most recent Post), the selected Post (latest when `p` is absent) with its Status, time and duration, and a sidebar of the last 30 Posts with a "Load more" button. Agent output renders as HTML through `react-markdown` + `remark-gfm` with no raw HTML; external links open in a new tab with `rel="noopener noreferrer"`. URLs are bookmarkable and back/forward works. See `../spec.md` (Web).

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] The web data module pages a Job's Posts 30 at a time, newest first, with a cursor; gets the latest Post; gets a Post by timestamp (emulator e2e)
- [ ] Sidebar items show a Status dot, date/time and title; the selected Post is highlighted
- [ ] Clicking a sidebar item or menu entry updates the URL; reload keeps the place; back/forward works
- [ ] An unknown slug or missing Post shows a clear message; a Job with no Posts shows an empty state
- [ ] Raw HTML in output is not rendered; links work
- [ ] Dashboard cards link here
- [ ] `scripts/check.sh --full` passes
