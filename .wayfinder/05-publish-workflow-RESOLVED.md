## Question

Should posts auto-publish when crons complete, or require manual review in FireCMS before publishing?

## Resolution

**Publishing workflow: Auto-publish (immediate)**

Posts created by the Hermes agent go live immediately to Firestore. No draft state, no review gate.

**Rationale:**
- 6 crons daily = too frequent for manual review
- Archive captures full history; errors are visible in post content
- Cron output is deterministic; no need for human approval

**Schema impact:** None. No `published` field needed. Schema from ticket 02 remains as-is.

**FireCMS configuration:**
- Hide draft/publish UI (no status field to manage)
- Display all posts by `timestamp` DESC
- Allow manual edits (if you spot an error, fix it in FireCMS, no re-run needed)

**Dashboard rendering:**
- Query: `SELECT * FROM /categories/{category}/posts ORDER BY timestamp DESC`
- No filtering; all posts visible
