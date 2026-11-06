# Cron Dashboard to Firebase Blog + Archive

## Problem Statement

Currently, 6 daily cron jobs report their output to Telegram (4 jobs) or local archive (2 jobs). This limits visibility, searchability, and persistence. The output channel is ad-hoc; there's no unified dashboard or blog archive. Adding or modifying crons requires manual Telegram configuration changes.

## Solution

Build a Firebase-hosted blog + archive dashboard that:
- Displays cron job outputs as dated posts, organized by job category
- Persists all runs (full audit trail) in Firestore
- Provides a unified, searchable interface (FireCMS admin + static blog view)
- Requires Google OAuth login (solo user)
- Integrates with Hermes Agent to post cron results automatically
- Replaces Telegram as the primary reporting channel

## User Stories

1. As a solo user, I want to view all cron outputs in one place, so that I don't have to check Telegram and local archives separately
2. As a solo user, I want outputs organized by cron job name/category, so that I can find results for a specific job easily
3. As a solo user, I want a permanent archive of all cron runs (with timestamps), so that I can audit historical job behavior
4. As a solo user, I want Google OAuth login, so that I don't manage separate credentials
5. As a solo user, I want cron outputs to post automatically, so that I don't have to manually capture and upload them
6. As a solo user, I want to see cron job status (success/fail/warning), so that I can quickly identify failed runs
7. As a solo user, I want to see cron duration, so that I can track performance regressions
8. As a solo user, I want large outputs stored separately (Cloud Storage), so that Firestore docs don't bloat
9. As a solo user, I want the dashboard to load quickly, so that I can check status in seconds (static site + client SDK)
10. As a solo user, I want the admin UI (FireCMS) to auto-generate CRUD forms, so that I can edit posts without custom code
11. As a Hermes agent, I want a clear JSON input contract from crons, so that I can validate and process posts reliably
12. As a Hermes agent, I want to retry Firestore writes with backoff, so that transient failures don't lose cron output
13. As a Hermes agent, I want to fail loudly (exit non-zero) on persistent write failures, so that the user is alerted to investigate
14. As a cron operator, I want minimal changes to existing cron scripts, so that onboarding is quick (just add one post-run call)

## Implementation Decisions

### CMS & Dashboard Platform
- **FireCMS (primary choice)**: Native Firestore integration, auto-generated React admin UI, Google OAuth built-in, free Spark tier sufficient for solo use
- **Fallback**: Custom Next.js + Firestore if full UI control is needed (not recommended)
- **Rationale**: Other CMSes (Strapi, Payload, Sanity, Ghost, Directus) either lack Firestore support or require paid hosting/databases

### Firestore Data Model
```
/categories/{job_name}/posts/{timestamp}
  - title: string (cron job display name)
  - category: string (redundant denorm for cross-category queries)
  - timestamp: string (ISO-8601, doc ID, sortable)
  - status: enum (success | fail | warning)
  - output: string (cron stdout; inline if <1MB)
  - duration: number (seconds)
  - logUrl: string (optional, Cloud Storage path if output >1MB)
```

**Archival**: Forever (Spark tier storage cost negligible for solo use)

### Firebase Hosting & Auth
- **Hosting region**: us-central1 (default, no cost impact on Spark)
- **Firestore location**: us-east1 (default)
- **Auth method**: Firebase Auth + Google provider (native, no custom OAuth)
- **Session**: 30-day persistent (Firebase default, no explicit logout needed)
- **Hosting strategy**: Static site (Next.js SSG) on Firebase Hosting + client-side Firebase SDK
  - No server-side rendering
  - FireCMS SPA runs in browser, reads Firestore directly after auth gate
  - Minimal latency, no backend cost

### Firestore Security Rules
```javascript
match /categories/{category}/posts/{postId} {
  allow read: if request.auth.uid == "[USER_UID]";
  allow write: if request.auth.uid == "[USER_UID]" || 
                   request.auth.uid == "[HERMES_SERVICE_ACCOUNT_UID]";
}
```

**Auth to Firestore**:
- User: Google OAuth via Firebase Auth
- Hermes Agent: Service account key (JSON, stored in Hermes secrets)
- Service account UID extracted from key, embedded in rules

### Cron-to-Firestore Integration
- **One shared Hermes Agent** (not per-cron)
  - All 6 crons call same agent with JSON input
  - Centralized error handling, retry logic, auth
  - ~3,000 tokens/day (negligible cost)

- **Agent input contract** (JSON, cron passes):
  ```json
  {
    "job_name": "ai-skills-top-10",
    "status": "success|fail|warning",
    "output": "stdout text",
    "timestamp": "2026-11-06T09:30:00Z",
    "duration": 42
  }
  ```

- **Agent logic**:
  1. Validate JSON input
  2. If output >1MB: upload to Cloud Storage, set `logUrl`
  3. Create Firestore doc at `/categories/{job_name}/posts/{timestamp}`
  4. On error: retry 3x (1s, 2s, 4s exponential backoff)
  5. If retries fail: exit non-zero (cron fails, alerts user)
  6. On success: exit 0

- **Cron wrapper** (bash):
  ```bash
  START=$(date +%s)
  # ... run cron job ...
  STATUS="success"  # or "fail"/"warning"
  END=$(date +%s)
  hermes-agent post-to-firestore <<EOF
  {
    "job_name": "ai-skills-top-10",
    "status": "$STATUS",
    "output": "$(cat output.log)",
    "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
    "duration": $((END - START))
  }
  EOF
  ```

### Publishing & Blog Rendering
- **Publishing workflow**: Auto-publish (posts live immediately)
  - No draft state, no manual review gate
  - Rationale: 6 crons daily, high volume; errors visible in post text
  - Schema: No `published` field needed
  - FireCMS: Hides draft/publish UI, allows edits only

- **Dashboard query**: `SELECT * FROM /categories/{category}/posts ORDER BY timestamp DESC`
  - No filtering; all posts visible
  - Client-side pagination in FireCMS UI

### Cron Jobs in Scope
1. AI Skills Top 10 (currently Telegram)
2. New Kids Movies (currently Telegram)
3. Novos Course Alert (currently Telegram)
4. Symlink Kids Media (currently local archive)
5. Roguelites Comments (currently local archive)
6. Steam Roguelike Radar (currently Telegram)

### Deployment Model
1. Create Firebase project (us-central1)
2. Enable Firestore (us-east1)
3. Enable Firebase Hosting
4. Configure Google OAuth in Firebase Console
5. Deploy Firestore security rules
6. Build + deploy Next.js static site to Firebase Hosting
7. Create service account, extract UID, update security rules
8. Store service account key in Hermes secrets
9. Create Hermes agent to post to Firestore
10. Update each cron script to call agent post-run
11. Test with one cron, verify docs appear in Firestore
12. Deploy to all 6 crons

## Testing Decisions

### Test Strategy
- Test external behavior: Firestore writes, auth gates, cron retry logic
- Do NOT test: FireCMS internals (third-party), Firebase SDK (third-party)

### Test Seams
- **Highest seam**: Agent integration test
  - Mock cron input (JSON), verify Firestore doc created
  - Verify retry logic (simulate Firestore failure, check exponential backoff)
  - Verify error exit codes (non-zero on persistent failure)

- **Security rules test**:
  - Verify solo user can read/write
  - Verify service account can write
  - Verify unauthenticated requests denied

- **End-to-end (manual)**:
  - Run one cron, verify output appears in dashboard
  - Manually edit post in FireCMS, verify change persists
  - Simulate Firestore downtime, verify agent retries and fails cron

### Prior Art
- Existing Hermes skills: retry logic (`evidence-based-research`, `media-tools`)
- Firebase security rules: follow Firebase docs (community-tested patterns)

## Out of Scope

- Mobile app (web dashboard only)
- Email notifications (Firestore + web UI only)
- Multi-user roles or RBAC (solo account)
- Custom blog themes or styling (FireCMS defaults sufficient)
- Real-time subscriptions (static archive, no live updates)
- API endpoints for third-party integrations (Firestore reads via SDK only)

## Further Notes

- **Cost**: Free indefinitely on Spark tier (Firebase + FireCMS)
- **Maintenance**: Minimal — crons change infrequently; schema stable
- **Scaling**: If crons increase beyond 10/day, consider Cloud Functions to cache large outputs
- **Backup**: Firestore automatic backups included on all tiers
- **Next phase** (post-spec): `/to-tickets` to break into implementation tickets, then `/implement` to build
