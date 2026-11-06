## Question

Design the blog post schema and data model for Firestore. A post is generated per cron run, keyed by category (job name) and timestamp.

## Resolution

**Collection hierarchy:** `/categories/{name}/posts`
- `{name}` = cron job name (e.g., `ai-skills-top-10`, `steam-roguelike-radar`)
- Natural mapping to "posts under category X" UX
- Enables fast category-scoped queries

**Post document ID:** ISO-8601 timestamp (e.g., `2026-11-06T09:30:00Z`)
- Sortable, human-readable
- No collisions if crons don't run twice per second
- Timestamp field also stored in doc for redundancy/indexing

**Post document fields:**
- `title` (string): job run title
- `category` (string): redundant copy of category name (denormalized for queries)
- `timestamp` (timestamp): ISO-8601 string, doc ID
- `status` (enum): `success`, `fail`, `warning`
- `output` (string): cron stdout (inline if < 1 MB)
- `duration` (number): run time in seconds
- `logUrl` (string, optional): Cloud Storage path if output > 1 MB

**Archival:** Forever (no cleanup). Spark tier storage is cheap; full history preserves archive.

**Indexes needed:**
- `/categories/{name}/posts` ordered by `timestamp` DESC (default)
- Global query: `/posts` by `status` and `timestamp` (if dashboard needs cross-category filters)

**Firestore Rules (draft):**
```
match /categories/{category}/posts/{postId} {
  allow read: if request.auth != null && request.auth.uid == "[YOUR_UID]";
  allow write: if false; // Hermes agent writes via service account
}
```
