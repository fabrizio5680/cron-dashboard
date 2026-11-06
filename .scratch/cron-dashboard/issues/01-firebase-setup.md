# 01: Firebase project setup & Firestore schema

**What to build:** 

Firebase project fully provisioned and ready for the dashboard:
- Firebase project created in us-central1
- Firestore database initialized in us-east1
- `/categories/{job_name}/posts` collection structure ready
- Security rules deployed (solo user read/write, service account write)
- Service account created, UID extracted and embedded in rules
- Cloud Storage bucket configured for large outputs (>1MB)

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Firebase project created (us-central1)
- [ ] Firestore enabled (us-east1)
- [ ] Firebase Hosting enabled
- [ ] Google OAuth provider configured
- [ ] Firestore security rules deployed (read for user, write for user + service account)
- [ ] Service account created and UID extracted
- [ ] Cloud Storage bucket configured with lifecycle policy (keep posts forever)
- [ ] Test: Authentication gate works (unauthenticated read denied)
- [ ] Test: User can read/write (after Google OAuth)
- [ ] Test: Service account can write (via key)
