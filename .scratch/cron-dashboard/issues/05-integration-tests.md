# 05: Integration & smoke tests

**What to build:**

End-to-end verification that the full system works: cron → agent → Firestore → dashboard:
- Run all 6 crons once, verify all outputs appear on dashboard
- Manually edit a post in FireCMS (e.g., fix title), verify change persists
- Simulate Firestore downtime (disable write access temporarily), verify cron fails with non-zero exit
- Restore Firestore access, verify subsequent cron succeeds and posts correctly
- Verify large output (>1MB) is stored in Cloud Storage, logUrl is set, dashboard shows link
- Verify archival: posts from 30+ days ago still exist and are queryable
- Performance: dashboard loads in <3s (static site, client SDK)
- Security: Firestore rules prevent unauthenticated reads
- Final check: all 6 crons are producing posts in their respective categories

**Blocked by:** 02 (agent), 03 (dashboard), 04 (cron integration)

**Status:** resolved

- [ ] All 6 crons run successfully (manually triggered or wait for scheduled run)
- [ ] All 6 outputs appear in dashboard (categorized correctly)
- [ ] Manual edit in FireCMS persists (e.g., change post title, verify it sticks)
- [ ] Simulate Firestore write failure: disable service account key temporarily
- [ ] Verify cron fails (exit code 1) and user is alerted
- [ ] Re-enable service account, run cron again, verify success and post created
- [ ] Large output test: Create cron output >1MB, verify logUrl set, file in Cloud Storage
- [ ] Archival: Query posts older than 30 days, verify they exist
- [ ] Performance: Dashboard loads in <3s (measure with browser devtools)
- [ ] Security: Attempt to access Firestore without OAuth, verify denied
- [ ] Final: All 6 categories present with posts, no missing jobs

## Comments

- 2026-11-06: Tickets 01-04 and 06 are resolved on `feat/cron-dashboard`. Already verified: live Google sign-in on `/` and `/admin` (by the user), the >1MB Storage offload (live smoke test), anonymous Firestore read denied (403), and one live AI Skills post. Still to check by hand: all 6 crons posting, a FireCMS edit persisting, the failure path with a real Telegram alert, dashboard load time, and archival.
- 2026-11-06: All checks passed. Results:
  - All 6 crons ran and posted in their own categories, and the dashboard looked right (checked by the user).
  - FireCMS edits failed at first with "entity does not exist". Fixed in 9eb4ba0 with one collection per job; the user then confirmed an edit saved and persisted.
  - Key disabled: the sweeper failed 3 times with exit 1, and the user received the Telegram alert. Key re-enabled: the held run was posted.
  - Load times: signed-out page load under 0.7s, network quiet under 1.8s. Anonymous Firestore and Storage access both returned 403.
  - Archival: a backdated 2026-10-01 post was queryable and visible on `/` (checked by the user), then deleted.
