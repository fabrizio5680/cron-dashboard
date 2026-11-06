## Question

Research open-source CMS platforms that can run on Firebase Hosting or connect to Firestore. Compare against building a custom Next.js + Firestore dashboard for a blog + archive use case (6 daily cron jobs, solo user, Google OAuth, dated posts by category).

**What to evaluate:**
- Headless CMSes (Strapi, Payload CMS, Sanity, Tina CMS, Ghost, etc.)
- Can they run on Firebase Functions / Firebase Hosting?
- Data layer: native Firestore support or third-party?
- Admin UI included or build from scratch?
- Cost: free tier, scaling limits, Firebase pricing vs. CMS hosting
- Time to wire cron job posts into the CMS
- Google OAuth integration ease

**Deliverable:** Comparison matrix (CMS name, Firebase-compatible?, data layer, admin UI, cost, time-to-wire estimate, recommendation). Conclude: CMS or build custom?

## Notes

- This is research, not a decision. Surface facts and trade-offs; the answer shapes the next tickets.
- Custom Next.js + Firestore is the baseline (always possible, moderate effort, full control).
- Keep CMS research to tier-1 platforms that have real Firebase / Firestore stories.
