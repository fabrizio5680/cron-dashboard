# 07: Go live

**What to build:** The redesign runs on the live project. Deploy order: rules, then the agent (the main checkout's branch must contain it, since the crons run it from there), then the backfill against the live project, then the web. See `../spec.md` (Further Notes) and `docs/agents/runbook.md`.

**Blocked by:** 02, 06

**Status:** ready-for-agent

- [x] Rules deployed; anonymous access still denied
- [ ] Main checkout carries the new agent; the next cron Post updates its Registry doc live
- [x] Backfill run on the live project; all 6 Jobs on the Dashboard
- [x] Web deployed (HTTP 200 on /, /job/, /admin/; owner check by eye pending); Dashboard, Job page, Full log and `/admin` checked on the live site

## Comments

2026-11-06: rules + storage rules deployed; master fast-forwarded to f700f65 (crons now run the new agent); sweeper reinstalled to ~/.local/bin; backfill wrote 6 Registry docs; web deployed. Anonymous Firestore read 403. Pending: next cron Post updates its Registry doc; owner checks the live site.
