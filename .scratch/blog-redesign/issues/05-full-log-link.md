# 05: Full log link

**What to build:** Posts whose output was too large to store inline show a "Full log" link under the preview. On click, the page resolves the stored `gs://` log URL with Storage `getDownloadURL()` and opens it. The owner can read `logs/**` in Storage; nobody else can. See `../spec.md` (Rules, Web).

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] Rules e2e: owner reads Storage `logs/**`; anonymous and other users are denied
- [ ] Posts with a log URL show the link; clicking it opens the full log
- [ ] Posts without one show no link
- [ ] `scripts/check.sh --full` passes
