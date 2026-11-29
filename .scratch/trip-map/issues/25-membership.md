# 25: Membership

Status: ready-for-agent
Blocked by: 17
Spec: `.scratch/trip-map/spec.md`

**What to build:** a Members sheet in the Trip menu lists every email and marks "(creator)". Any Member adds an email, which is trimmed, lowercased and shape-checked; adding it is the whole invite. Afterwards the app offers "Copy invite link" (the Trip URL plus a short message). The creator sees Remove on every other row. Every non-creator sees "Leave Trip" (after a confirm step) at the bottom. The edit footer shows "(left)" for anyone whose email is no longer in `memberEmails`.

- [ ] A pure email-normalise module and its Vitest
- [ ] An invitee sees the Trip in their list at next sign-in with that account
- [ ] The creator is never offered Leave Trip
- [ ] Rules tests: any Member adds (`hasAll`); only the creator removes; `createdBy` stays in the list; a Member removes themselves; a Member can't remove another; the creator can't remove themselves; a leave that also changes another field is denied
- [ ] e2e round-trips add email, the invitee's access, creator remove, and Leave Trip followed by the no-access screen; checks the "(left)" label on a departed Member's item
