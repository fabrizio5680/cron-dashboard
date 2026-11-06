## Question

Design Firebase auth flow and deploy config. Solo user, Google OAuth login required before viewing dashboard.

## Resolution

**Firebase project setup:**
- Region: us-central1 (default, no cost difference for Spark tier)
- Firestore location: us-east1 (default)

**Authentication flow:**
- Firebase Auth + Google provider (native integration)
- No custom OAuth needed
- FireCMS integrates natively with Firebase Auth

**Hosting strategy:**
- Static site (Next.js SSG) on Firebase Hosting
- Client-side Firebase SDK (reads Firestore directly in browser after auth gate)
- No server-side rendering or backend needed
- Simpler, no cold starts

**Firestore security rules:**
```javascript
match /categories/{category}/posts/{postId} {
  allow read: if request.auth.uid == "[YOUR_UID]";
  allow write: if request.auth.uid == "[YOUR_UID]" || 
                   request.auth.uid == "[HERMES_SERVICE_ACCOUNT_UID]";
}
```
- User reads/writes via browser (Google OAuth)
- Hermes agent writes via service account (posts cron output)
- No read access for service account (writes only)

**Session management:**
- Firebase default (30 days persistent, refresh token auto-renews)
- Convenient for solo user

**Deployment checklist:**
1. Create Firebase project in us-central1
2. Enable Firestore (us-east1)
3. Enable Firebase Hosting
4. Configure Google OAuth provider (need Google Cloud console)
5. Deploy security rules
6. Deploy Next.js static site to Hosting
7. Configure service account for Hermes agent (extract UID for security rules)
