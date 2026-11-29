# 13: What edit history Places and Stays keep

Type: grilling
Status: open
Blocked by: none

## Question

Places, Stays and Interests already record `addedBy`, which is fixed to the caller (see Data model and Firestore rules). Should they also record who last edited them and when (`editedBy`, `editedAt`), and if they do, where does the card show it? Decide which edits count: is a background position refresh or a pin drag an edit (see How Google positions are refreshed and corrected)? Decide how the rules make the editor the caller, and whether only the last edit is kept or a history.
