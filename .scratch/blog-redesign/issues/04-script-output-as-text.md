# 04: Script output as plain text

**What to build:** Output from Hermes script Jobs (`no_agent`) shows as preformatted text, keeping line breaks; agent-Job output stays rendered markdown. The sweeper sends `format` (`text` or `markdown`), the agent validates and stores it, and the Job page picks the renderer. A missing `format` means `markdown`. See `../spec.md` (Post format).

**Blocked by:** 03

**Status:** ready-for-agent

- [x] Sweeper test: `format` is `text` for `no_agent` Jobs, `markdown` otherwise
- [x] Agent e2e: `format` is stored and read back; an invalid value exits 2; a missing one stores `markdown`
- [x] The Job page renders `text` Posts in `<pre>`
- [x] `scripts/check.sh --full` passes
