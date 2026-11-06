## Question

Should posts auto-publish when crons complete, or require manual review in FireCMS before publishing?

**What to clarify:**
- Auto-publish: posts appear immediately, archive is complete record of all runs
- Draft/review: posts need manual publish, catch errors before dashboard shows them
- Hybrid: auto-publish with edit capability (publish/unpublish in FireCMS)

**Impact:**
- Schema: do posts need a `published` boolean field? 
- FireCMS config: hide unpublished posts from view?
- Dashboard query: filter by `published == true` or show all?

**Deliverable:** Publishing workflow (auto vs. manual), schema update if needed, FireCMS UI behavior.

## Blocking

- None (post-schema ticket, depends on ticket 02 which is closed)
