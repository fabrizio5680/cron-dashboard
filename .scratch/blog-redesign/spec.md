# Spec: Blog redesign — per-Job pages, Dashboard, Registry

Status: ready-for-agent

Source: `brief.md` (the user's request and grilling decisions). Vocabulary: `GLOSSARY.md`.

## Problem Statement

The front site shows every Post from every Job in one long list. The owner cannot focus on one Job, cannot see at a glance which Jobs are healthy, and reads markdown output as raw text. Adding a new Hermes cron also needs a code change and a redeploy before it shows up in the site and in `/admin`, because the list of Jobs is hardcoded.

## Solution

- The landing page becomes a **Dashboard**: one card per Job, showing its latest Status, time, and title, with Stale Jobs marked.
- Each Job gets its own page. It shows the current Post rendered as clean HTML, with a sidebar history of the last 30 Posts and a "Load more" button.
- A menu switches between Jobs.
- The whole site is dark mode, designed with `/impeccable`.
- A **Registry** of Jobs, kept up to date by the posting agent, drives the menu, the Dashboard and `/admin`. A new Hermes cron appears everywhere after its first Run, with no redeploy.

## User Stories

1. As the owner, I want the landing page to show one card per Job, so that I see the health of every cron at a glance.
2. As the owner, I want each card to show the latest Status as a colour, so that failures stand out.
3. As the owner, I want each card to show the latest Post's time and title, so that I know what ran and when.
4. As the owner, I want a Job with no Post in 7+ days marked Stale, so that I notice crons that stopped running.
5. As the owner, I want to click a card to open that Job's page, so that I can read its output.
6. As the owner, I want a Job menu on every page, so that I can switch Jobs in one click.
7. As the owner, I want the menu ordered by most recent Post, so that active Jobs come first and dead ones sink.
8. As the owner, I want a Job page to open on its latest Post, so that I see the current result first.
9. As the owner, I want a sidebar listing the last 30 Posts of the Job, so that I can browse its history.
10. As the owner, I want each sidebar item to show a Status dot, date/time and title, so that I can scan for failures.
11. As the owner, I want a "Load more" button below the sidebar list, so that I can reach older Posts.
12. As the owner, I want clicking a sidebar item to show that Post, so that I can read past Runs.
13. As the owner, I want the selected Post highlighted in the sidebar, so that I know where I am.
14. As the owner, I want every Post to have its own bookmarkable URL, so that I can share or revisit it and a reload keeps my place.
15. As the owner, I want browser back/forward to move between the Posts and Jobs I visited, so that navigation feels normal.
16. As the owner, I want agent-Job output rendered as formatted HTML (headings, lists, tables, code, links), so that reports are easy to read.
17. As the owner, I want links in the output to work and open in a new tab, so that I keep my place on the dashboard.
18. As the owner, I want script-Job output shown as preformatted text, so that log line breaks and alignment are kept.
19. As the owner, I want raw HTML in LLM output not executed, so that a malicious or broken output cannot run script in my session.
20. As the owner, I want a "Full log" link on Posts whose output was too large to store inline, so that I can open the complete output.
21. As the owner, I want each Post's Status, time and duration shown above the output, so that I have the Run's context.
22. As the owner, I want the whole site in dark mode, so that it is comfortable to read.
23. As the owner on a phone, I want the history sidebar behind a "History" button in a drawer, so that the Post gets the full width.
24. As the owner on a phone, I want a compact Job menu, so that switching Jobs works on a small screen.
25. As the owner, I want both the site and `/admin` to stay behind my Google sign-in, so that nobody else can read the output.
26. As the owner, I want a clear message for an unknown Job slug or missing Post, so that a bad link does not show a blank page.
27. As the owner, I want a clear empty state for a Job with no Posts, so that I know it has not run.
28. As the owner, I want a new Hermes cron to appear in the menu, the Dashboard and `/admin` after its first Run, so that I never edit code or redeploy for it.
29. As the owner, I want the 6 existing Jobs in the Registry from day one, so that the new site is complete at launch.
30. As the owner, I want a Job's display name to come from its Hermes name, so that the site uses the names I chose.
31. As the owner, I want posting to keep working if the Registry update fails, so that no Run output is lost. (See Implementation Decisions.)
32. As the owner, I want the Dashboard to load fast, so that a glance stays a glance.

## Implementation Decisions

**Registry**
- New Firestore collection `categories`, one doc per Job, id = Job slug. Fields: `name` (display name), `lastPostAt` (timestamp), `lastStatus` (`success`|`warning`|`fail`), `lastTitle`.
- The posting agent upserts the Registry doc on every successful Post, after the Post write. It only moves `lastPostAt` forward: an older Post (late retry) must not overwrite a newer summary.
- If the Registry write fails after the Post is written, the agent still exits 0 and logs a warning; the next Post repairs the Registry. The Post is the source of truth.
- The input `title` already carries the Job display name; the agent writes it as `name`. The per-Post `title` stays editable in `/admin`; `lastTitle` copies the Post's title at write time.
- One-off idempotent backfill script, run with the service account: for each Job collection, read the latest Post and upsert the Registry doc. Safe to run twice.

**Post format**
- New Post field `format`: `markdown` | `text`. The sweeper sets `text` for Hermes script jobs (`no_agent`) and `markdown` for agent jobs. The agent validates it; missing means `markdown` (old Posts and old callers).

**Rules**
- Firestore: owner read on `categories/{slug}`; no client writes (the service account bypasses rules).
- Storage: owner read on `logs/**`.

**Web**
- Routes (static export, no new dynamic paths): `/` Dashboard; `/job/?j=<slug>&p=<timestamp>`, where no `p` means the latest Post; `/admin` FireCMS.
- A web data module is the one seam the UI uses: list the Registry (sorted by `lastPostAt` desc); page a Job's Posts 30 at a time, newest first, with a cursor for "Load more"; get one Post by timestamp; get the latest Post.
- `/admin` builds its FireCMS collections from the Registry at runtime; the hardcoded Job list is removed.
- Markdown: `react-markdown` + `remark-gfm`, raw HTML not rendered. External links get `target="_blank" rel="noopener noreferrer"`. `format: text` renders in `<pre>`.
- "Full log": on click, resolve the Post's `logUrl` with Storage `getDownloadURL()`.
- Stale = `lastPostAt` older than 7 days, computed in the browser.
- Mobile: the sidebar becomes a drawer behind a "History" button; the menu collapses.
- Visual design: dark mode, direction set with `/impeccable` before the UI is built.

## Testing Decisions

- Good tests check external behaviour at a seam: what lands in the data store, or what a public function returns. They never test internal helpers or component markup.
- Per `CODING_STANDARDS.md`, e2e tests save every write and read it back from the data store.
- Seams:
  1. **Agent e2e** (Firestore emulator): pipe JSON in, read back the Post (incl. `format`) and the Registry doc. Cases: first Post creates the doc; a newer Post updates it; an older Post does not regress it. Backfill tested at the same seam. Prior art: existing agent e2e suite.
  2. **Sweeper bash test**: `format` is `text` for `no_agent`, `markdown` otherwise. Prior art: the existing sweeper test.
  3. **Rules e2e**: the owner reads `categories` and Storage `logs/**`; anonymous and other users are denied. Prior art: the existing firebase rules suite.
  4. **Web data module** (emulator): Registry ordering, 30-per-page paging with cursor, latest Post, Post by timestamp, unknown slug. Prior art: the existing web e2e suite.
- No UI component tests; design is checked by eye on the deployed site.

## Out of Scope

- An `archived` flag to hide deleted Jobs (later, if needed).
- Editing in `/admin` beyond the current editable `title`.
- Search, filters, notifications, charts.
- Light mode or a theme toggle.
- Pretty path URLs.
- Per-job Stale thresholds.

## Further Notes

- The crons run the agent from the main checkout; deploying the agent change means the main checkout's branch must contain it.
- Deploy order: rules and agent first, backfill, then the web.
- Live facts and FireCMS gotchas: `docs/agents/runbook.md`.
