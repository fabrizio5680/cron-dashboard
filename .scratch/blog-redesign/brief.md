# Blog redesign: brief

Input for `/grill-with-docs`, then ticket(s). Not a spec yet.

## The user's request (verbatim, 2026-11-06)

> for the frontend site, I want to see 1 cron type per page, a cron name menu to select which cron blog i want to see, on landing on the blog type, i want to see the current blog and a list of the last 30 or so on the side bar to see past blogs. The markdown should be formatted to nice html and links should work. The site should be dark mode also, use /impeccable skill for design

## Agreed so far

- Both `/` (blog) and `/admin` (FireCMS) stay behind owner Google sign-in.
- **Job registry** (approved 2026-11-06): the agent (`agent/post-to-firestore.js`) upserts `categories/{slug}` with display name + last post time on every post. The blog's cron menu and the FireCMS `/admin` collections are built from it at runtime, replacing the hardcoded `JOBS` in `web/src/firebase.ts`. Owner read rule for `categories/{slug}`. One-off backfill for the 6 existing jobs. Goal: a new Hermes cron appears in the menu and `/admin` with no redeploy.
- Route: `/grill-with-docs`, then ticket, then `/impeccable` design direction, then `/implement` (TDD), then `/code-review`. Single session; not `/wayfinder`.

## Open questions for the grilling

- URL scheme under static export (e.g. `/job/?j=<slug>&p=<timestamp>`), bookmarkable posts.
- What `/` shows: most recently updated job, or a status overview of every job.
- Sidebar: fixed ~30 or "load more"; status colour per item.
- Large outputs (>1MB): the `gs://` `logUrl` is not openable in a browser; signed download URL?
- Mobile: sidebar collapses into a drawer?
- Markdown: renderer and sanitising for LLM output (links open how?).
