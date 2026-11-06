# Destination

A Firebase-hosted blog + archive dashboard that displays cron job outputs as dated posts, categorized by job type. Single-user Google login gate. Hermes agent posts updates to Firestore; blog renders from Firestore. Replaces Telegram as the reporting channel for 6 active cron jobs.

## Notes

- **Crons in scope**: AI Skills Top 10, New Kids Movies, Novos Course Alert, Symlink Kids Media, Roguelites Comments, Steam Roguelike Radar
- **Current outputs**: 4 to Telegram, 2 to local archive
- **Post structure**: Category/job name → one dated post per run
- **Auth**: Google login (solo user)
- **Skills to load**: research (CMS options), prototype (dashboard mockup), domain-modeling (post schema), grilling (Firebase setup decisions)

## Decisions so far

- **[CMS Selection: FireCMS](../.wayfinder/01-cms-research.md)**: FireCMS chosen as primary (native Firestore, auto admin UI, free Spark tier, Google OAuth built-in, 2–3 days to production). Custom Next.js + Firestore is fallback if full UI control is needed. All other CMSes ruled out (unsupported, cost, complexity).
- **[Firestore Schema](../.wayfinder/02-firestore-schema-RESOLVED.md)**: `/categories/{name}/posts` nested structure, ISO-8601 timestamps as doc IDs, fields: `title`, `category`, `timestamp`, `status`, `output`, `duration`, `logUrl` (for large outputs). Forever archival.
- **[Firebase Auth & Deploy](../.wayfinder/03-firebase-auth-deploy-RESOLVED.md)**: us-central1 default regions. Firebase Auth + Google provider. Static Next.js SSG on Hosting + client-side SDK. Security rules: solo user reads, user + Hermes service account write. 30-day persistent sessions.
- **[Cron-to-Firestore Integration](../.wayfinder/04-cron-to-firestore-RESOLVED.md)**: One shared Hermes agent, all 6 crons call with JSON input (job_name, status, output, timestamp, duration). Service account key auth. Retry 3x exponential backoff on Firestore failures, exit non-zero to alert.
- **[Publishing Workflow](../.wayfinder/05-publish-workflow-RESOLVED.md)**: Auto-publish (posts live immediately, no review gate). Schema unchanged. FireCMS hides draft UI.

## Not yet specified

(none — all in-scope decisions captured as tickets)

## Out of scope

- Mobile app (focus on web dashboard)
- Email notifications (Firestore + web UI only)
- Multi-user roles (solo account, no RBAC)
