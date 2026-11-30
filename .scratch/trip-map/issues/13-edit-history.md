# 13: What edit history Places and Stays keep

Type: grilling
Status: resolved
Blocked by: none

## Question

Places, Stays and Interests already record `addedBy`, which is fixed to the caller (see Data model and Firestore rules). Should they also record who last edited them and when (`editedBy`, `editedAt`), and if they do, where does the card show it? Decide which edits count: is a background position refresh or a pin drag an edit (see How Google positions are refreshed and corrected)? Decide how the rules make the editor the caller, and whether only the last edit is kept or a history.

## Answer

Decided with the owner on 2026-11-29. This adds to Data model and Firestore rules.

1. **Last edit only**: Places, Stays and Interests gain `editedBy` (the caller's lowercased email) and `editedAt` (server time). Each edit overwrites the previous one. Rejected: a `history` subcollection (twice the writes, more rules, a browsing UI, and one more level for Trip delete to clean up); no edit record at all.
2. **What counts as an edit**: every deliberate Member action, meaning any field change (including an Interest's colour), a pin drag, Change place, and "Not on Google". The Trip-open refresh from How Google positions are refreshed and corrected never counts, and neither does the position deletion when that refresh fails, because the Member who happens to open the Trip didn't make those changes.
3. **Rules**: every update must take one of two paths.
   - **Member edit**: `request.resource.data.editedBy == request.auth.token.email.lower()` and `request.resource.data.editedAt == request.time` (the client sends `serverTimestamp()`).
   - **Refresh**: `diff(resource.data).affectedKeys().hasOnly(['position', 'positionFetchedAt'])` with `positionSource == 'google'` before and after. This covers both the refreshed position and its removal. Neither edit field changes.
   At create, `editedBy` and `editedAt` are absent. Tests in `firebase/test/trip.rules.test.js`: one case for each path, plus a rejected spoofed `editedBy`.
4. **Display**: one footer line on the Place card, the Stay card and the Interest edit sheet: `Added by ana · edited by marco (left), 2 days ago`. It uses relative time and the existing email-prefix and "(left)" rules. With no edit it shows "Added by ana" only. Pins, the side panel and the Stay list are unchanged. No exact-time tooltip.
5. **Not covered**: the Trip doc gets no edit fields (it has no card, and Save this view would change them constantly). Deletes leave no trace, so there's no tombstone.
