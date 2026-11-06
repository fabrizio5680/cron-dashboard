# 06: Read-only blog view at `/`, CMS moved to `/admin`

**What to build:**

The spec promises "FireCMS admin + static blog view". Ticket 03 shipped only the FireCMS admin, at `/`. Add the blog view:
- `/`: a read-only blog of cron posts, grouped by category (job), newest first within each. Each post shows title, timestamp, status (success/fail/warning visibly distinct), duration, and output rendered as preformatted text. If `logUrl` is set, show a link or note for the full log.
- `/admin`: the existing FireCMS admin, moved here unchanged.
- Both routes require Google sign-in as the owner, using the same owner check as the CMS. Signed-out visitors see the sign-in prompt on either route.
- Static export still works on Firebase Hosting. Deep links to `/admin` and `/` both resolve.
- Plain styling. No custom theme (spec: out of scope).

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] `/` renders posts by category, newest first, with all schema fields
- [ ] `/admin` serves FireCMS (existing e2e moved/updated)
- [ ] Sign-in gate on both routes, owner-only
- [ ] Link between the two views
- [ ] Hosting rewrites updated so `/admin/**` and `/` both load
- [ ] Test: signed-out sees sign-in on `/` and `/admin`
- [ ] Test: owner sees posts from 2 categories on `/`, newest first
- [ ] Test: FireCMS still loads at `/admin` and edits a title
- [ ] Build + deploy to Hosting
