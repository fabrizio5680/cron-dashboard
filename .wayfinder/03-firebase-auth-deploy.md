## Question

Design Firebase auth flow and deploy config. Solo user, Google OAuth login required before viewing dashboard.

**What to clarify:**
- Firebase project setup: Hosting region, Firestore location, Functions region
- OAuth: Google Sign-In (redirect flow) or Firebase Auth + Google provider?
- Session management: cookies, tokens, how long until re-auth?
- Hosting: static site (Next.js SSG) or server-side (Next.js SSR on Functions)?
- Security rules: Firestore read/write, who can see what (solo user = read their own posts)?

**Deliverable:** Firebase deployment plan (project config, auth flow diagram, security rules sketch, hosting strategy).

## Blocking

- `01-cms-research` (shapes whether we use Firebase Hosting directly or a third-party)
