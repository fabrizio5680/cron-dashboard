# 02: `/admin` built from the Registry

**What to build:** `/admin` builds one FireCMS collection per Job from the Registry at runtime, instead of the hardcoded Job list. A Job that appears in the Registry shows up in `/admin` with no redeploy. Editing stays limited to the Post title. See `../spec.md` (Web) and the FireCMS gotchas in `docs/agents/runbook.md`.

**Blocked by:** 01

**Status:** ready-for-agent

- [x] The hardcoded Job list is gone; collections come from the Registry
- [x] Adding a Registry doc in the emulator makes a new collection appear after reload
- [x] Editing a Post title still saves and persists
- [x] `scripts/check.sh --full` passes
