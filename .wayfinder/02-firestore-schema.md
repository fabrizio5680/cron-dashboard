## Question

Design the blog post schema and data model for Firestore. A post is generated per cron run, keyed by category (job name) and timestamp.

**What to clarify:**
- Post document structure: fields, types, constraints
- Collection hierarchy: `/categories/{name}/posts/{dateTime}` or flat `posts` with category field?
- Metadata: job status (success/fail/warning), run duration, output excerpt, full log link
- Archival: how long do posts live? Purge old runs?
- Indexing: queries by category, date range, status?

**Deliverable:** Firestore schema (collections, documents, field types). Should be informed by CMS research (if a CMS is chosen, its schema may dictate this).

## Blocking

- `01-cms-research` must be resolved first (CMS choice affects schema shape)
