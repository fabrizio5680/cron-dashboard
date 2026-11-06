# 07: Go live

**What to build:** The redesign runs on the live project. Deploy order: rules, then the agent (the main checkout's branch must contain it, since the crons run it from there), then the backfill against the live project, then the web. See `../spec.md` (Further Notes) and `docs/agents/runbook.md`.

**Blocked by:** 02, 06

**Status:** ready-for-agent

- [ ] Rules deployed; anonymous access still denied
- [ ] Main checkout carries the new agent; the next cron Post updates its Registry doc live
- [ ] Backfill run on the live project; all 6 Jobs on the Dashboard
- [ ] Web deployed; Dashboard, Job page, Full log and `/admin` checked on the live site
