# 11: How Membership works over a Trip's life

Type: grilling
Status: resolved
Blocked by: none

## Question

How does a person become a Member, and how does a Member stop being one? Membership so far: any Member adds emails to the Trip's lowercased `memberEmails` list, and only the creator removes one (see Data model and Firestore rules). Decide: (a) what an invite is: an email sent to the address, or the Trip just appears at that Google user's next sign-in; (b) whether a Member can leave a Trip themselves, which needs a rules change because only the creator removes today; (c) what happens to a removed or departed Member's `addedBy` Places, Stays and Interests (kept as they are, kept with a "former Member" label, or something else); (d) what a signed-in user who isn't on a Trip's list sees when they open its link.

## Answer

Decided with the owner on 2026-11-29. Field names are from Data model and Firestore rules.

1. **Invite**: adding an email to `memberEmails` is the whole invite. The app sends nothing. The Trip appears in that person's Trip list at their next sign-in with that Google account. After an add, the app offers **Copy invite link** (the Trip URL plus a short message), which the Member sends themselves. Before adding, the app trims and lowercases the email and checks its basic shape. Rejected: app-sent email, because it needs server code or the Trigger Email extension plus SMTP.
2. **Leaving**: any Member except the creator can **Leave Trip** after a confirm step. The rule allows an update when `memberEmails` loses exactly the caller's email and no other field changes. The creator can't leave (`createdBy` stays in the list), so their only exit is deleting the Trip. Rejected: no leaving (ask the creator); a creator leave with an ownership transfer.
3. **A departed Member's items**: their Places, Stays and Interests stay as they are. The app shows "added by ana (left)" whenever `addedBy` is not in `memberEmails`. This is computed when shown, so no data changes and no new rule is needed. Rejected: unlabelled; deleting the items.
4. **No access**: a signed-in person who isn't on the Trip's list sees "You're signed in as bob@gmail.com. This Trip isn't shared with that address. Ask a Member to add it.", with a **Switch Google account** button and a link to their Trip list. The screen doesn't reveal whether the Trip exists or what it's called, and a missing Trip shows the same screen. Someone who isn't signed in sees Google sign-in first. Rejected: a request-access flow; a silent redirect.
5. **A mistyped email**: the rule stays the same, so only the creator removes emails. The Member adds the right email, and the creator removes the wrong one. A stray email gives access only to whoever owns that address, so the creator should clean it up. Rejected: undoing your own addition for a short time (`invitedBy` map); any Member removing any email.
6. **Where it's managed**: a **Members** sheet from the Trip menu. It lists the full emails and marks the creator with "(creator)". It has **Add email** and **Copy invite link**, a **Remove** on each other row for the creator only, and **Leave Trip** at the bottom for everyone else. It doesn't show whether an invitee has signed in, because the app doesn't track that.

Rules tests: add cases to `firebase/test/trip.rules.test.js` for leaving (a Member removes self; a Member can't remove another; the creator can't remove self; a leave that also changes another field is denied).
