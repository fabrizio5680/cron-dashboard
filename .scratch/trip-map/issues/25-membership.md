# 25: Membership

Status: resolved
Blocked by: 17
Spec: `.scratch/trip-map/spec.md`

**What to build:** a Members sheet in the Trip menu lists every email and marks "(creator)". Any Member adds an email, which is trimmed, lowercased and shape-checked; adding it is the whole invite. Afterwards the app offers "Copy invite link" (the Trip URL plus a short message). The creator sees Remove on every other row. Every non-creator sees "Leave Trip" (after a confirm step) at the bottom. The edit footer shows "(left)" for anyone whose email is no longer in `memberEmails`.

- [x] A pure email-normalise module and its Vitest
- [x] An invitee sees the Trip in their list at next sign-in with that account
- [x] The creator is never offered Leave Trip
- [x] Rules tests: any Member adds (`hasAll`); only the creator removes; `createdBy` stays in the list; a Member removes themselves; a Member can't remove another; the creator can't remove themselves; a leave that also changes another field is denied
- [x] e2e round-trips add email, the invitee's access, creator remove, and Leave Trip followed by the no-access screen; checks the "(left)" label on a departed Member's item

## Comments

Built on branch `trip/25-membership`.

- **Email normalise** (`trip/src/members/email.ts`): `normaliseEmail(raw)` returns the trimmed, lowercased email, or null unless it is `local@domain.tld` with no spaces. Pure, no imports, so the seed script can reuse it.
- **Members sheet** (`trip/src/members/MembersPanel.tsx`), Trip menu > Members: rows with "(creator)", "Add by email" + Add, then "Copy invite link" (clipboard text names the Trip and the invitee's email and ends with `<origin>/trips/<id>`). The creator gets "Remove <email>" buttons on other rows; non-creators get "Leave Trip" > "Yes, leave". Leaving needs no navigation: the Trip listener loses access and TripView shows the no-access screen.
- **Writes**: add is `arrayUnion`, creator remove and Leave are `arrayRemove`, each a single-field `updateDoc` of `memberEmails`. The app rejects a duplicate before writing.
- **Rules** (`firebase/trip.rules`): a second `allow update` for membership. It needs `memberEmails` to be the only changed key, `createdBy` still in the list, and one of: the new list `hasAll` the old (add), the caller is the creator (any removal), or new == old `removeAll([me()])` (Leave). A membership change and a settings edit in one write is denied. The rules don't check that added emails are lowercase; the app normalises.
- "(left)" needed no change: `editFooter` already marks anyone not in `memberEmails`. The e2e checks it on an Interest; Place and Stay cards get it from the same function.
