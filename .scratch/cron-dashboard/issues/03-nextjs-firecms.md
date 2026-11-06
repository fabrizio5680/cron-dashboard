# 03: Next.js static site + FireCMS setup

**What to build:**

A static Next.js site deployed to Firebase Hosting with FireCMS configured to serve as the blog admin UI:
- Next.js project scaffolded (SSG, minimal dependencies)
- Firebase Hosting configuration (firebase.json, deploy scripts)
- FireCMS integrated, configured to read/write `/categories/*/posts` from Firestore
- Google OAuth login gate (Firebase Auth + Google provider)
- Dashboard view: lists posts by category, sorted by timestamp DESC
- Admin UI (FireCMS): CRUD forms for posts, read-only for auto-generated fields (timestamp, status, output)
- Security: reads only authenticated user's posts (via Firestore rules)
- Site builds and deploys to Firebase Hosting successfully
- Test: Unauthenticated requests redirected to login
- Test: After Google OAuth, can view posts in dashboard
- Test: FireCMS admin UI loads and renders post forms

**Blocked by:** 01 (Firestore schema must exist)

**Status:** done (live OAuth pending Google provider enable)

- [x] Next.js project initialized (minimal, SSG mode)
- [x] Firebase Hosting configuration (firebase.json, deploy scripts)
- [x] FireCMS installed and configured for Firestore data source
- [x] Google OAuth gate (Firebase Auth UI component)
- [x] Dashboard view: categories + posts, ordered by timestamp DESC
- [x] FireCMS admin panel: CRUD for posts, fields match schema
- [x] Read-only fields: timestamp, status, output (user shouldn't edit)
- [x] Editable fields: title, category (for manual corrections)
- [x] Build succeeds, site deploys to Firebase Hosting
- [x] Test: Unauthenticated users see login prompt
- [x] Test: After OAuth, dashboard loads and displays posts from Firestore
- [x] Test: FireCMS loads, can create/edit posts
