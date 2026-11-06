# 04: Integrate crons with agent

**What to build:**

Wire all 6 cron jobs to call the Hermes agent post-run, so each cron completion results in a post on the dashboard:
- Modify cron wrapper scripts: capture exit code, build JSON input, call agent
- JSON input includes: job_name, status (success/fail based on exit code), output (from stdout/stderr log), timestamp, duration
- Deploy wrapper changes to all 6 crons: AI Skills, New Kids Movies, Novos Alert, Symlink Media, Roguelites, Steam Roguelike
- Test with one cron: run manually, verify output appears in dashboard
- Verify Firestore doc created with correct fields and timestamp
- Verify FireCMS shows the new post in admin UI

**Blocked by:** 02 (agent must exist and work)

**Status:** ready-for-agent

- [ ] Cron wrapper script updated: capture status, output, duration
- [ ] JSON payload constructed correctly (job_name, status, output, timestamp, duration)
- [ ] Agent called with JSON input via stdin
- [ ] Exit code propagated: cron inherits agent exit code (0 on success, 1 on agent failure)
- [ ] All 6 crons modified (scripts live in /home/ubuntu/.hermes/cron/jobs.json or relevant config)
- [ ] Test: Run AI Skills cron manually, check Firestore for new doc
- [ ] Test: Verify post appears in dashboard within seconds
- [ ] Test: FireCMS admin shows the new post with correct fields
- [ ] Test: Failed cron (simulated) creates post with status=fail
