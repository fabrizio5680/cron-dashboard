# 08: How the seed Places get in

Type: grilling
Status: resolved
Blocked by: none

## Question

How do the 15 Amsterdam seed Places (and their two Interests, Coffeeshop and Smoker-friendly bar) get into the first Trip: a one-off Admin SDK script against the `trip-map` database, a paste box in the app, or typed in one by one; how is each `googlePlaceId` and `position` resolved (Places text search, by whom, with what review of the match); and given Data model and Firestore rules, who is `addedBy` on seeded items?

## Answer

Decided with the owner on 2026-11-29.

1. **Mechanism**: a one-off Admin SDK script, `trip/scripts/seed-amsterdam.mjs`, with `firebase-admin` as a `trip/` devDependency. It runs as the owner through `gcloud auth application-default login`, not with the Hermes service account. Rejected: a paste box in the app (UI used once); typing all 15 by hand (kept only as the fallback for rows the review drops).
2. **Seed data**: the 15 names and two Interests (Coffeeshop, Smoker-friendly bar) sit inline in the script. Only Café Hill Street Blues gets a note ("Reconfirm smoking"); the other notes stay empty, for the owner to fill in the app.
3. **Matching**: Places Text Search (New) per name, restricted to Amsterdam, with a second Maps key restricted to the Places API (the browser key only allows website referrers). The key goes in `~/.config/trip-map/maps.env`. Before writing, the script prints a review table (typed name, Google name, address, distance from the centre). The owner confirms each row y/n, and a dropped row is added by hand in the app. Confirmed Places get `googlePlaceId`, `position`, `positionSource: 'google'` and `positionFetchedAt: now`. The `name` is the typed name, never Google's.
4. **Trip doc**: `name: 'Amsterdam'`, `timeZone: 'Europe/Amsterdam'`, `memberEmails` and `createdBy` set to the owner (lowercased), and no `mapCenter` or `mapZoom`, so the map fits the Places. `startDate` and `endDate` come from the required `--start YYYY-MM-DD --end YYYY-MM-DD` flags. Every `addedBy` on seeded items is the owner's email.
5. **Allowlist**: the script merges the owner's email into `config/tripCreators.emails`. It never removes anyone; other creators are still added by hand in the console.
6. **Colours**: the two Interests take their colours by the rule decided in "How an Interest gets its colour" (for a palette: Coffeeshop first, Smoker-friendly bar second). The script imports that rule from the app's code, with no hardcoded hex, so the script waits on that ticket.
7. **Safety**: the script targets the Firestore emulator by default, so the same seed fills local dev. `--prod` prints `cron-dashboard-fb5680` / `trip-map` and asks for confirmation. If the owner already has a Trip named `Amsterdam`, the script stops instead of creating a duplicate.
