# Blog redesign: brief

Input for `/grill-with-docs`, then ticket(s). Not a spec yet.

## The user's request (verbatim, 2026-11-06)

> for the frontend site, I want to see 1 cron type per page, a cron name menu to select which cron blog i want to see, on landing on the blog type, i want to see the current blog and a list of the last 30 or so on the side bar to see past blogs. The markdown should be formatted to nice html and links should work. The site should be dark mode also, use /impeccable skill for design

## Agreed so far

- Both `/` (blog) and `/admin` (FireCMS) stay behind owner Google sign-in.
- **Job registry** (approved 2026-11-06): the agent (`agent/post-to-firestore.js`) upserts `categories/{slug}` with display name + last post time on every post. The blog's cron menu and the FireCMS `/admin` collections are built from it at runtime, replacing the hardcoded `JOBS` in `web/src/firebase.ts`. Owner read rule for `categories/{slug}`. One-off backfill for the 6 existing jobs. Goal: a new Hermes cron appears in the menu and `/admin` with no redeploy.
- Route: `/grill-with-docs`, then ticket, then `/impeccable` design direction, then `/implement` (TDD), then `/code-review`. Single session; not `/wayfinder`.

## Grilling decisions (2026-11-06)

1. URLs: `/job/?j=<slug>&p=<timestamp>`. No `p` = latest post. New jobs work without redeploy.
2. `/` is a dashboard: one card per job (name, last status, last post time, last title), each linking to `/job/?j=<slug>`.
3. Registry doc `categories/{slug}` = `{name, lastPostAt, lastStatus, lastTitle}`, upserted by the agent on every post. Dashboard = one query.
4. Sidebar: 30 posts + "Load more" (Firestore cursor, next 30). Item = status colour dot, date/time, title.
5. Markdown: `react-markdown` + `remark-gfm`, no raw HTML. External links `target="_blank" rel="noopener noreferrer"`.
6. Sweeper sends `format: "markdown"|"text"` (from the job's `no_agent`); agent stores it; `text` renders in `<pre>`.
7. Full log (>1MB): "Full log" link calls Storage `getDownloadURL()` on click; Storage rule lets the owner read `logs/**`.
8. Mobile: the history sidebar becomes a drawer behind a "History" button; the job menu becomes a select/hamburger. Final look from `/impeccable`.
9. Backfill: one-off idempotent `agent/backfill-categories.js` upserts the registry from each job's latest post.
10. Deleted jobs stay, menu sorted by `lastPostAt` desc; dashboard marks a job "stale" after 7+ days with no post. No archive flag yet.
