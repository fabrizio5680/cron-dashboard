# 01: Registry and Dashboard

**What to build:** The owner opens `/` and sees a Dashboard: one card per Job with its latest Status colour, time and title, and Stale Jobs (no Post in 7+ days) marked. Each card links to `/job/?j=<slug>`. The cards come from the Registry, which the posting agent keeps current on every Post. A one-off backfill fills it for the existing Jobs. See `../spec.md` (Registry, Rules, Web).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Every successful Post upserts the Job's Registry doc: `name`, `lastPostAt`, `lastStatus`, `lastTitle`
- [ ] An older Post (late retry) does not overwrite a newer Registry summary
- [ ] A failed Registry write after the Post is written still exits 0, with a warning logged
- [ ] Owner can read the Registry; anonymous and other users cannot (rules e2e)
- [ ] The backfill script fills the Registry from each Job's latest Post; running it twice gives the same result (e2e)
- [ ] The web data module lists the Registry sorted by `lastPostAt` desc (emulator e2e)
- [ ] `/` shows the Dashboard cards with Stale marking; still behind owner sign-in
- [ ] `scripts/check.sh --full` passes
