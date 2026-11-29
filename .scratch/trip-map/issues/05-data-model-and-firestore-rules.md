# 05: Data model and Firestore rules

Type: grilling
Status: open
Blocked by: 01, 03, 07

## Question

In the named database `trip-map`, what Firestore shape holds Trips, their Members (by email, before they've ever signed in), Places, Interests, Stays and the Trip-creation allowlist (collections, fields, keys), what the security rules in `firebase/trip.rules` are (only Members read and write a Trip; only the creator deletes it; only allowlisted emails create one; `addedBy` is set to the caller and can't be faked), and which fields are Google-sourced (place ID; lat/lng refreshed within 30 days) versus Member-entered (names, notes, dragged positions, Stay precision flag), given ticket 01: no travel-time cache, and EEA display limits on Places content?
