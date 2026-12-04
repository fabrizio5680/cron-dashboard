# Spec: Trip map app

Status: ready-for-agent

Sources: `.scratch/trip-map/map.md`, the `## Answer` of every ticket in `.scratch/trip-map/issues/` (01–14), and `GLOSSARY.md`. Where tickets disagree, the later ticket wins. Ticket 12 replaces ticket 03's transit departure. Ticket 13 replaces ticket 07's "only who added". Ticket 06 confirms the EEA billing that ticket 01 left open.

## Problem Statement

The owner is planning a trip to Amsterdam with friends. They have a list of Places they want to visit (coffeeshops and smoker-friendly bars) and several candidate Stays from Booking.com, Airbnb and other sites. Today the only way to decide where to stay is to open each listing, look up each Place, and ask Google Maps for walking, cycling and transit times one pair at a time. The friends coming along can't see or add to the same list. Once a Stay is booked, nothing records it, and the candidates that lost are either deleted or clutter the comparison.

## Solution

A standalone trip map app on its own Firebase Hosting site in the same Firebase project as the cron dashboard. It shares that project's Auth, but it has its own named Firestore database. It keeps Google's real basemap, place icons and transit layer untouched, and draws its own pins, sheets and type in the Munich '72 direction (`.impeccable/surfaces/trip-src-tripview-tsx.md`, ticket 28). It takes no design from the cron dashboard.

A signed-in Member opens a Trip and sees:

- its Places, as pins coloured by Interest
- its Stays, as 🛏 pins
- a left column (a bottom sheet on a phone) that ranks Stays by how many Places are within 15 minutes on foot, by bike or by public transport, and lists the Places on the map, sortable by name, Rating or minutes

Selecting a Stay labels every Place pin with its minutes from that Stay. Tapping a Place shows minutes from every Stay in all three modes, plus "Open in Google Maps".

Members add Places and Stays in the app. A Stay can start from a pasted Booking.com or Airbnb link, which fills in the dates and guest count. Members invite each other by email, and all Members are equal, except that only the creator removes Members or deletes the Trip. A Member marks Stays booked, and the unbooked ones are dimmed but kept.

Amsterdam is the first Trip. A one-off script seeds it with 15 Places.

## User Stories

### Signing in and Trips

1. As a Member, I want to sign in with my Google account, so that I don't need another password.
2. As a Member, I want a list of the Trips I belong to, sorted by start date, so that I can open the one I'm planning.
3. As a signed-in person who belongs to no Trips, I want an empty Trip list, so that I know nothing has been shared with me yet.
4. As an allowlisted person, I want a "New Trip" action, so that I can start planning a new destination.
5. As a person who isn't allowlisted, I want no "New Trip" action, so that I'm not offered something I can't do.
6. As a Trip creator, I want to give the Trip a name, start and end dates, and a time zone, so that dates and transit times make sense for the destination.
7. As a Trip creator, I want to copy Interests from one of my earlier Trips into the new Trip, so that I don't recreate the same categories.
8. As a Member, I want to edit a Trip's name, dates and time zone, so that the Trip stays accurate as plans change.
9. As a Member, I want "Save this view" to store the current map centre and zoom on the Trip, so that everyone opens the Trip framed the same way.
10. As a Member opening a Trip with no saved view, I want the map to fit all its Places, or to show Europe if there are none, so that I start somewhere useful.
11. As the creator, I want to delete a Trip after typing its name to confirm, so that I can't delete it by accident.
12. As the creator, I want a Trip delete that stopped halfway to be safe to run again, so that a dropped connection doesn't leave a broken Trip.

### Membership

13. As a Member, I want to add a travel mate's email to the Trip, so that they can see and edit it.
14. As a Member, I want the app to trim, lowercase and shape-check an email before adding it, so that small typos and capital letters don't break the invite.
15. As a Member who has just added someone, I want a "Copy invite link" button (the Trip URL plus a short message), so that I can send the invite myself, because the app sends no email.
16. As an invitee, I want the Trip to appear in my Trip list the next time I sign in with that Google account, so that I need no sign-up step.
17. As a Member, I want a Members sheet in the Trip menu that lists every email and marks "(creator)", so that I can see who has access.
18. As the creator, I want a Remove button on every other Member's row, so that I can remove someone or a mistyped email.
19. As a Member who isn't the creator, I want "Leave Trip" (after a confirm step) at the bottom of the Members sheet, so that I can leave a Trip I'm not going on.
20. As the creator, I want the app not to offer me "Leave Trip", so that a Trip never loses its creator. My only way out is deleting the Trip.
21. As a Member, I want items a departed Member added to stay and to show "added by ana (left)", so that the Trip loses no work when someone leaves.
22. As a signed-in person opening a Trip link I'm not a Member of, I want a screen that says which email I'm signed in as, with "Switch Google account" and a link to my Trip list, so that I can fix a wrong-account problem myself.
23. As a Trip's Members, we want that no-access screen to reveal nothing about the Trip, not even whether it exists, so that a leaked link reveals nothing.
24. As a person who isn't signed in, I want Google sign-in first when I open a Trip link, so that I land on the Trip afterwards.

### Interests

25. As a Member, I want to create an Interest (for example Coffeeshop) in a Trip, so that I can group Places.
26. As a Member, I want a new Interest to get a readable colour automatically, so that I don't have to choose one.
27. As a Member, I want the automatic colour to avoid one that already looks the same as another Interest (same colour and same mark: the Pictogram, or the initials when there is none), so that pins stay distinguishable.
28. As a Member, I want to change an Interest's colour to another palette colour, so that I can match my own mental map.
29. As a Member picking a colour that clashes, I want a warning "Looks the same as <Interest>", but I still want the choice allowed, so that I keep control.
30. As a Member, I want every Place pin to show the Interest's Pictogram, or its initials when it has none (Coffeeshop → C, Cannabis café → CC, Smoker-friendly bar → SB), so that I can tell Interests apart without relying on colour.
30a. As a Member, I want to give an Interest one of 10 Pictograms (cup, glass, food, park, museum, music, shop, view, boat, must-see), or none, so that its pins say what it is at a glance. The bed is the Stays' own.
31. As a Member, I want Interest names to be unique within a Trip, ignoring case, so that two Interests can't be confused.
32. As a Member, I want the app to refuse to delete an Interest that Places still use ("3 Places use this, so move them first"), so that no Place is orphaned by accident.
33. As a Member, I want a Place whose Interest is missing to show a grey "?" pin labelled "No Interest", so that I can spot it and fix it.
34. As a Member, I want to filter the map by Interest with chips, so that I can compare Stays against only the Places I care about.

### Places

35. As a Member, I want to add a Place by searching Google Places and picking a result, so that its pin lands in the right spot.
36. As a Member, I want to add a Place by tapping the map, so that I can add somewhere Google doesn't list.
37. As a Member, I want every Place to need a typed name and exactly one Interest, so that the map shows names we chose (the EEA terms forbid showing Google's).
38. As a Member, I want a free-text note on a Place, so that I can record things like "reconfirm smoking".
39. As a Member, I want a Place card with its name, Interest, note, a minutes table and "Open in Google Maps ↗", so that I have everything about that Place in one place.
40. As a Member, I want "Open in Google Maps" to open the matched Google place, or a search for its coordinates when it has no Google match, so that I can see reviews, hours and photos there.
41. As a Member, I want "Change place" to reopen Places search with the name filled in, so that I can fix a wrong match without retyping.
42. As a Member, I want to drag a pin (or use "Move pin" and tap) to nudge its position, so that I can mark the right building or entrance while keeping the Google link.
    - Added 2 Dec 2026: a Member can lock a Place's or Stay's pin ("Pin locked" on its card). A locked pin can't be dragged, its card hides Change place and Move pin, and the rules refuse a Member edit that moves it until a separate edit unlocks it. Stored as `locked: true`, absent when unlocked.
43. As a Member, I want "Not on Google: place by hand" inside Change place, so that I can drop the Google match entirely and tap a position.
44. As a Member, I want to edit and delete any Place, so that the list stays tidy.

### Stays

45. As a Member, I want to add a Stay by pasting any link, or none, so that I'm not limited to two sites.
46. As a Member pasting a Booking.com or Airbnb link, I want the check-in date, check-out date and guest count read from the URL, so that I type less.
47. As a Member pasting any other link, including a short share link, I want it saved as-is and labelled with its domain, so that I can still open it later.
48. As a Member, I want to place a Stay by Places search (hotel name, address, street or area) or by a map tap, so that it gets a position.
49. As a Member, I want every Stay to need a typed name, and to have an optional total price in euros, so that I can compare Stays by cost.
50. As a Member, I want the per-night price worked out from the dates and total, so that I can compare Stays of different lengths.
51. As a Member, I want an Airbnb Stay to start as approximate, drawn with a ±400 m circle, so that I don't trust a fuzzy pin too much.
52. As a Member, I want one toggle that flips a Stay between exact and approximate, so that I can fix it once the host sends the address.
53. As a Member, I want the dates, guests, link, note and position of a Stay to be editable at any time, so that it reflects the latest listing.
54. As a Member, I want the rules to refuse a check-out on or before check-in, so that impossible dates never get saved.
55. As a Member, I want a Stay with no link to have no "open listing" button, so that the UI doesn't offer a dead link.
56. As a Member, I want to delete any Stay, so that I can drop one that's no longer available.
57. As a Member, I want the same Change place, drag and Not on Google tools on a Stay as on a Place, so that I correct both the same way.

### Comparing Stays

58. As a Member, I want 🚶 Walk, 🚲 Cycle and 🚆 Transit mode chips at the top of the side panel, so that I can compare in the mode I'll travel in.
59. As a Member, I want Stays ranked by how many visible Places are within 15′ in the chosen mode, with ties broken by median minutes, so that the best-placed Stay is on top.
60. As a Member, I want each Stay row to show its source, price, an "approx. location" flag, its median minutes and a ≤10′/≤20′/≤30′ bar, so that I can compare at a glance.
61. As a Member, I want selecting a Stay to label every Place pin with its minutes from that Stay, shown above the pin, so that I can read the map directly.
62. As a Member, I want the Place card's table to show minutes from every Stay in all three modes, with the selected Stay highlighted, so that I can compare Stays for one Place.
63. As a Member, I want the walk and cycle beta warning in the panel footer, so that I know those times are Google beta data.
64. As a Member on a phone, I want the side panel to become a bottom sheet, so that the map stays usable on a small screen.

### Place and Stay lists

93. As a Member, I want every Place and Stay on the map also in a list, so that I can find one without hunting for its pin.
94. As a Member, I want choosing a row to centre the map on its pin, zoomed in to at least street level, and open the same card a pin tap opens, so that the list and the map work as one.
95. As a Member, I want the row of the open card highlighted and scrolled into view, whether I opened it from the row or the pin, so that I can see where it sits in the list.
96. As a Member, I want the Place list to show only the Places whose pins are on the map, following the Interest chips, so that the list and the map agree.
97. As a Member, I want each Place row to show its Interest glyph, name, minutes from the selected Stay and Rating score, so that I can compare Places at a glance.
98. As a Member, I want to sort the Place list A–Z, by Rating or by Minutes, defaulting to Minutes when a Stay is selected and A–Z otherwise, with Places that have no value last and ties A–Z, so that I can pick the best or the nearest.
99. As a Member, I want my sort remembered per Trip on my device and never shared, so that it doesn't change for the others.
100. As a Member on a desktop, I want the bar, the Stay list and the Place list in a full-height left column with the map filling the rest, so that a focused pin is never under a panel.
101. As a Member on a phone, I want the lists in a bottom sheet that I toggle between peek (the handle and the bar: Add Place, Add Stay and the chips) and half by tapping its handle, dropping to peek when I choose a row, so that the map stays usable.

### Ratings

102. As a Member, I want a Place to carry a Rating (score 0–5, review count, source and month taken), shown on its card as "4.6 · 3,246 reviews · Google via Wanderlog, Nov 2026", so that I know how well reviewed it is and how old that figure is.
103. As a Member, I want to edit or clear a Place's Rating, so that I can correct or drop a stale score.
104. As the owner, I want the seed to carry each venue's Rating from my catalogue, and a one-off backfill to add them to my existing Amsterdam Places without touching anything else, so that the Rating sort works from day one.

### Transit departure time

65. As a Member, I want transit times calculated for one weekday and time for all Stays, so that every Stay is compared on the same transit service.
66. As a Member, I want the default to be the weekday of the Trip's start date at 20:00 in the Trip's time zone (Friday 20:00 with no start date), so that the default fits a typical evening out.
67. As a Member, I want the active Transit chip to read "🚆 Transit · Sat 20:00 ▾" and open a picker (Mon–Sun, time in 15-minute steps, Reset to default), so that I can change it where the numbers are.
68. As a Member, I want my chosen time saved on this device only, so that my choice doesn't reshuffle anyone else's ranking.
69. As a Member, I want only the transit times to recompute, once, when the picker closes, so that typing doesn't spend quota.
70. As a Member, I want the old transit minutes greyed with a spinner while they recompute, and kept with a "Transit times failed, retry" note on failure, so that I never see a blank map.
71. As a Member, I want the Place card's transit column header to show the same "Sat 20:00", so that I know which service the minutes describe.
71a. As a Member, I want transit times for a start date more than 100 days away to use the next matching day from today, with a short note saying so, because Google has no transit timetable that far ahead.

### Booking

72. As a Member, I want to mark a Stay booked or not booked from its card, so that the Trip records what we reserved.
73. As a Member on a split trip, I want several Stays booked at once, so that each stretch of dates has its own Stay.
74. As a Member, I want booked Stays listed first, sorted by check-in with undated ones last, and showing "✓ Booked", so that the plan reads in date order.
75. As a Member, I want unbooked Stays dimmed, with grey, smaller but tappable 🛏 pins, in a collapsed "Not booked (n)" section, so that the backups stay but don't distract.
76. As a Member, I want the 15′ ranking to apply only within "Not booked", so that the backups stay ranked in case a booking falls through.
77. As a Member, I want the Place card to list unbooked Stays greyed below the booked ones, so that the booked times stand out.
78. As a Member opening a Trip, I want the booked Stay whose dates cover today selected by default (otherwise the next upcoming booked Stay, then the first booked Stay), so that the pins show minutes from where I'm actually staying.
79. As a Member, I want clearing the last booking to restore the normal comparison view, so that a cancelled booking is easy to undo.

### Authorship and edits

80. As a Member, I want every Place, Stay and Interest to record who added it, so that I know whom to ask about it.
81. As a Member, I want one footer line "Added by ana · edited by marco, 2 days ago" on the Place card, Stay card and Interest edit sheet, so that I can see the latest change.
82. As a Member, I want names shown as the part of the email before the @, so that the line stays short.
83. As a Member, I want the background position refresh not to count as an edit, so that opening a Trip doesn't make it look as if I changed things.
84. As a Member, I want the rules to fix "added by" and "edited by" to the real caller, so that nobody can fake another Member's name.

### Google position freshness

85. As a Member, I want Google-sourced positions older than 25 days refreshed automatically when a Trip opens, so that the app stays within Google's 30-day storage limit without my doing anything.
86. As a Member, I want a Google-sourced position older than 30 days never shown, so that the app never shows coordinates that are out of date under Google's terms.
87. As a Member, I want an item whose refresh failed listed as unplaced with a "Place again" prompt, so that I can fix it.

### Seeding Amsterdam (owner)

88. As the owner, I want a one-off script that creates the Amsterdam Trip with its two Interests and 15 Places, so that the first Trip is ready without typing.
89. As the owner, I want the script to show each Google match (typed name, Google name, address, distance from the centre) and ask y/n before writing, so that wrong matches never get in.
90. As the owner, I want the script to target the emulator by default and to ask for confirmation with `--prod`, so that I can't write to production by accident.
91. As the owner, I want the script to stop if I already have a Trip named Amsterdam, so that running it twice makes no duplicate.
92. As the owner, I want the script to add my email to the allowlist without removing anyone, so that I can create Trips afterwards.

## Implementation Decisions

### App and hosting

- Standalone static single-page app: Vite + React + TypeScript, `@vis.gl/react-google-maps`, the Firebase JS SDK. It lives in a top-level `trip/` folder of this repo and shares the existing `firebase.json` and `.firebaserc` (project `cron-dashboard-fb5680`). It needs no router beyond Trip list, Trip view and no-access screens.
- Hosting site `trip-map-fb5680`, target `trip`, deployed with `firebase deploy --only hosting:trip`. The `hosting` config becomes an array, so the dashboard site is untouched.
- Maps key ("API key 3") and Map ID are injected at build time as `VITE_MAPS_KEY` and `VITE_MAP_ID` from `~/.config/trip-map/maps.env`. The key is public in the bundle, so its allowed-website rule protects it. Allowed websites are `http://localhost/*`, `http://127.0.0.1/*` and, before first deploy, `https://trip-map-fb5680.web.app/*`. Never use a port wildcard: it gives a false `ACCESS_DENIED`. Set per-API daily quotas on the key before the first deploy.
- No design from the cron dashboard (no observatory theme, `DESIGN.md` or `PRODUCT.md`). The map uses a Map ID with vector rendering, tilt and rotation off. It shows Google's POIs and the transit layer, and uses Advanced Markers with `<Pin>` colours; an Interest's Pictogram is the Pin's glyph image.
- The repo check script gains `trip/` typecheck and unit-test steps. The rules test gains `trip.rules` cases. The trip e2e joins the `--full` emulator steps.
- No admin screen. The Firebase console is the emergency fallback.

### Google Maps Platform usage (ToS-driven)

- **Travel times are never stored**, in Firestore or across sessions. Routes `computeRouteMatrix` runs live in the browser, once per mode (Stays × Places), and is held in memory for the session. Transit results are memoised by weekday and time.
- WALK and BICYCLE are beta, so show a warning in the panel footer.
- Places: request only Essentials fields (`id`, `location`). Never store or show `displayName` or address with the map, because billing is EEA (Ireland). All shown names are Member-typed. Ratings are stored anyway, as a sourced snapshot, by the owner's choice: see `docs/adr/0001-store-third-party-place-ratings.md`.
- Place IDs may be stored indefinitely. Google-sourced latitude/longitude may be stored for at most 30 days.
- "Open in Google Maps" is built from `query_place_id` (free). Without a place ID it falls back to `query=lat,lng`.
- Every Google call (Places text search/autocomplete, Place Details, Routes matrix) goes through **one Google adapter module** with a small interface: search places, get place location, compute a matrix for one mode. The app takes it by injection, so e2e can swap in a fake.

### Data model (named Firestore database `trip-map`, rules in their own file wired through the `firestore` array in `firebase.json`)

- `trips/{tripId}`: `name`; `startDate`, `endDate` (`'YYYY-MM-DD'`); `timeZone` (IANA); `mapCenter {lat, lng}`, `mapZoom` (optional, from "Save this view"); `memberEmails: string[]` (lowercased); `createdBy`; `createdAt`. No edit fields.
- `trips/{tripId}/places/{id}`: `name` (required); `note`; `interestId` (required); `googlePlaceId?`; `position? {lat, lng}`; `positionSource` (`'google' | 'member'`); `positionFetchedAt?` (only when `'google'`); `rating? {score (0–5), count (integer ≥ 0), source (non-empty), takenOn ('YYYY-MM')}`; `addedBy`; `addedAt`; `editedBy?`; `editedAt?`. Only these fields are allowed.
- `trips/{tripId}/stays/{id}`: `name` (required); `link?`; `checkIn?`, `checkOut?` (`checkOut > checkIn` when both are set); `guests?` (integer); `totalPriceCents?` (integer euro cents); `precision` (`'exact' | 'approximate'`); `booked?` (bool, absent when not booked); the same position fields and `googlePlaceId` as a Place; `note`; `addedBy`; `addedAt`; `editedBy?`; `editedAt?`.
  - The source (Booking.com, Airbnb, a domain, or none) is derived from `link` when shown and never stored. It sets the default `precision` once, at create: Airbnb is approximate, everything else exact. How the pin was placed never changes `precision`.
  - The per-night price is computed when shown.
- `trips/{tripId}/interests/{id}`: `name`; `color` (one of the 8 colour names); `pictogram?` (one of the 10 Pictogram names); `addedBy`; `addedAt`; `editedBy?`; `editedAt?`. The initials are derived from `name` and never stored; how a name is drawn is the app's alone (`docs/adr/0003-interest-colours-stored-as-names.md`).
- `config/tripCreators`: `emails: string[]` (lowercased). Edited in the console only.
- "Added by" display uses the email prefix, with "(left)" when `addedBy` is not in `memberEmails`. A later `memberNames[email]` map can be added without a migration.
- Queries: the Trip list is `where('memberEmails', 'array-contains', myEmail)`, sorted by `startDate` in the client. An open Trip uses three listeners (Places, Stays, Interests) with no paging. No composite indexes.

### Firestore rules

- Every rule needs `email_verified`. Every child read or write needs the caller in the parent Trip's `memberEmails` (one `get()`).
- **Allowlist**: `get` only if the caller is on it, and no client writes. The app shows "New Trip" only if this `get` succeeds.
- **Trip create**: the caller is allowlisted, `createdBy == caller`, `memberEmails == [caller]`, and only known fields are present.
- **Trip update**, one of three paths:
  - Member edit: any field except `memberEmails`, `createdBy` and `createdAt`.
  - Add emails: `memberEmails` keeps every existing entry (`hasAll`), and only the creator may remove one. `createdBy` must stay in the list.
  - Leave: `memberEmails` loses exactly the caller's email, nothing else changes, and the caller is not the creator.
- **Trip delete**: creator only. The client deletes children in batches first and the Trip doc last, because child rules read the parent.
- **Child create**: `addedBy == caller`, `addedAt == request.time`, no `editedBy` or `editedAt`, and only allowed fields. Interest `color` must be one of the colour names, and `pictogram`, when set, one of the Pictogram names. Stay `checkOut > checkIn` when both are set, and `booked` must be a bool.
- **Child update**, one of two paths:
  - Member edit: `editedBy == caller` (lowercased), `editedAt == request.time`, and `addedBy` and `addedAt` unchanged.
  - Refresh: `affectedKeys().hasOnly(['position','positionFetchedAt','googlePlaceId'])` with `positionSource == 'google'` before and after. This covers a refreshed position, its removal, and a new `googlePlaceId` when Place Details returns a different ID. Decided with the owner on 2026-11-29: ticket 13 listed only the two position fields, which would have denied ticket 10's place-ID update.
- **Child delete**: any Member.
- The palette hexes are duplicated in the rules, because rules can't import. A test catches drift.

### Pure trip-logic modules (no I/O; shared by the app, the seed script and tests)

Written in erasable TypeScript only (no enums), so Node 24 runs them directly for the seed script.

- **Colour**: `PALETTE` holds the names, in order: green, orange, sky, yellow, teal, lime, violet, coral. `COLOURS` in `trip/src/interests/colour.ts` is the only place a name becomes a hex value. There's no red (Stay pins) and no grey (No Interest, `#5f6368`, glyph "?").
  - `glyphFor(name)`: split on whitespace (hyphens stay in a word), take the first letter of each of the first 2 words, uppercased and unaccented. A leading emoji or digit is kept as is.
  - `pickColour(existingInterests, newName, pictogram?)`: skip colours whose Interest has the same mark (Pictogram, or initials when none). Of the rest, take an unused colour, or else the least-used one. Ties go to the earlier palette colour.
  - Copied Interests keep their colour and Pictogram.
- **Stay link parse**: given a URL, return the source (`booking` / `airbnb` / domain / none), the dates and guests, and the default precision. Booking.com uses `checkin` / `checkout` / `group_adults`. Airbnb uses `check_in` / `check_out` / `adults`. Other links return no dates or guests and are kept as-is. The function never fetches anything.
- **Ranking**: given Stays, visible Places, a mode and a minutes matrix, return the booked group (sorted by `checkIn`, undated last) and the not-booked group, ranked by the count of Places ≤15′ with ties broken by median. Return the ≤10′/≤20′/≤30′ buckets and median for each Stay. With nothing booked there's one ranked group.
- **Default selection**: given Stays and today in the Trip's time zone, pick the booked Stay covering today, else the next upcoming booked Stay, else the first booked Stay. With nothing booked, keep the existing behaviour (the top-ranked Stay).
- **Transit departure**: the default is the weekday of `startDate` at 20:00, or Friday 20:00 with no `startDate`. The resolved date is the next date with that weekday on or after the later of today and `startDate`, at that time in the Trip's `timeZone`. Routes plans transit only up to 100 days after the request ([transit-route](https://developers.google.com/maps/documentation/routes/transit-route)), so a resolved date more than 99 days ahead falls back to the next date with that weekday on or after today, and a short note under the mode chips says so while Transit is active.
- **Position freshness**: given an item and now, classify it as fresh, due for refresh (Google-sourced and older than 25 days), expired (older than 30 days, so hide the pin), or member/unplaced (skip it).
- **Edit footer**: given `addedBy`, `editedBy`, `editedAt`, `memberEmails` and now, return the text "Added by ana · edited by marco (left), 2 days ago".
- **Email normalise**: trim, lowercase and check the basic shape.

### Position refresh and correction

- On Trip open, the client finds items due for refresh and calls Place Details (`id,location`) for each. It writes `position` and `positionFetchedAt: serverTimestamp()`, plus a new `googlePlaceId` if the response `id` differs. This happens in any Member's client. Two clients refreshing at once write the same values, which is harmless.
- Expired pins are hidden while the refresh runs. If Place Details answers `NOT_FOUND`, the client deletes `position` and `positionFetchedAt` and keeps `googlePlaceId` and `positionSource: 'google'`. The item is then listed as unplaced.
- If the call itself fails (network or quota), a position that is due but not yet expired is kept and retried on the next open. It is deleted the same way only once it is expired, so the 30-day limit still holds. Decided with the owner on 2026-11-29, so that a short outage doesn't unplace every pin.
- Closed places are not detected, because `businessStatus` is not an Essentials field. Members fix them with Change place.
- Accepted limit: a Trip nobody opens keeps expired coordinates until its next open. There's no server sweep.
- Change place sets the Google fields again and leaves the name and note alone. A drag or Move pin sets `positionSource: 'member'`, drops `positionFetchedAt`, and keeps `googlePlaceId` and `precision`. Not on Google removes `googlePlaceId`, and the pin is then placed by a tap.

### UI composition

- Desktop (over 640px): a full-height left column holds the bar (Add Place, Add Stay, Interest chips, "Not on the map"), the Stay list (mode chips, booked group, then a collapsed "Not booked (n)", the beta footer), then the Place list. The map fills the rest. On a phone the map is on top and the same content sits in a bottom sheet with two heights, peek and half; choosing a row drops it to peek, a pin tap leaves it, and opening Add Place, Add Stay, Fix position or the Trip menu raises it to half. Those panels replace the lists while open.
- Choosing a list row pans the map to centre the pin, zooms to max(current, 16) and opens its card; choosing a Stay row also selects it. The open card's row is highlighted.
- The Place list sort (A–Z, Rating, Minutes) is a pure module (`trip/src/places/placeOrder.ts`) and is kept per Trip in the device's localStorage, like the transit departure.
- Place card (info window): name, Interest, note, a minutes table for every Stay × 3 modes (selected Stay highlighted, unbooked greyed below, transit header showing the departure), "Open in Google Maps ↗", Change place, Move pin, and the edit footer.
- Stay card: source, link button (if any), dates, guests, total and per-night price, precision toggle, Booked toggle, note, Change place, Move pin, edit footer.
- Stay pins are red 🛏. Booked Stays get a check. Unbooked Stays, once any Stay is booked, are grey and smaller. Approximate Stays get a ±400 m circle.
- Trip menu: Members sheet, Save this view, Trip settings, and Delete Trip (creator only).
- No-access screen, shared by "not a Member" and "Trip missing".

### Seed script

- `seed-amsterdam` is a one-off Node script and a `trip/` devDependency on `firebase-admin`. It runs as the owner through application-default credentials, never as the Hermes service account. It targets the emulator by default. `--prod` prints the project and database and asks to confirm.
- It needs `--start` and `--end` (`YYYY-MM-DD`). It creates the Trip `Amsterdam` (`Europe/Amsterdam`, owner as creator and only Member, no saved view), Coffeeshop (green, cup) and Smoker-friendly bar (violet, glass), and the 15 inline Places. Only Café Hill Street Blues gets a note ("Reconfirm smoking").
  - Coffeeshop: Rookies, Original Dampkring, Siberië, Abraxas, Family First, Jolly Joker, Green Place, Grey Area, 1e Hulp, Boerejongens, Prix d'Ami, Barney's Coffeeshop.
  - Smoker-friendly bar: Barney's Uptown, Kashmir Lounge, Café Hill Street Blues.
- Matching uses Places Text Search (New), restricted to Amsterdam, with a second Places-only server key stored in the same env file. The owner confirms each row y/n. Confirmed rows get Google position fields. Dropped rows are added by hand in the app.
- It merges the owner's email into the allowlist and never removes anyone. It stops if the owner already has a Trip named `Amsterdam`.

## Testing Decisions

A good test checks external behaviour through the highest seam that can see it: what the rules allow or deny, what a pure function returns, what the user sees and what lands in Firestore. Tests never check component internals, hook calls or how a module is structured. Three seams, agreed with the owner:

1. **Firestore rules**: a new trip rules test file, run by the existing firebase test command under the emulator, using `@firebase/rules-unit-testing`. Prior art: the existing dashboard rules test. If the emulator can't serve a named database, test the trip rules against the default database under a separate emulator project ID, and confirm this early in the build. Cases cover at least:
   - unverified email denied
   - a non-Member denied a read or write, on the Trip and each subcollection
   - the allowlist readable only by those on it; Trip create only by the allowlisted, with `memberEmails == [caller]`
   - adding emails allowed; a non-creator removing an email denied; the creator removing one allowed; `createdBy` and `createdAt` immutable
   - leave: a Member removing themselves allowed; removing another denied; the creator removing themselves denied; a leave that changes another field denied
   - Trip delete by the creator only
   - child create needs `addedBy == caller` and no edit fields; unknown fields denied
   - the Member-edit path needs `editedBy == caller` and `editedAt == request.time`; a spoofed `editedBy` denied
   - the refresh path allowed for position fields and `googlePlaceId` on Google-sourced items only, and denied if it touches another field or flips `positionSource`
   - every colour name accepted and a hex value or unknown name rejected; every Pictogram accepted and the bed or an unknown name rejected (the test imports `PALETTE` and `PICTOGRAMS`, so drift fails)
   - Stay `checkOut <= checkIn` denied; non-bool `booked` denied
2. **Pure trip logic**: Vitest unit tests on the colour, Stay link parse, ranking, default selection, transit departure, position freshness, edit footer and email normalise modules. Prior art: the web Vitest suite (the CMS config test). These are table-driven input/output tests with no mocks. Dates use a fixed "now" and the Trip time zone.
3. **App end to end**: Playwright against the Auth and Firestore emulators. Prior art: the web e2e suite (its emulator-gated specs, seeding helpers and REST wipe). The Google adapter is replaced by a deterministic fake (fixed search results, fixed locations, a minutes matrix from a table). No real Google call is made, and no key is needed.
   - Following `CODING_STANDARDS.md`, every write path acts, saves, and then reads the value back from the emulator through the Admin SDK or REST, not only from the UI. Write paths: create Trip, add/edit/delete Place, Stay and Interest, change Interest colour, drag pin, Change place, Not on Google, precision toggle, booked toggle, Save this view, add email, Leave Trip, creator remove, and delete Trip.
   - Read-side scenarios: the ranking order and pin labels shown for a known matrix; the booked/not-booked layout and default selection; the no-access screen for a non-Member and for a missing Trip; the transit picker rerunning only the transit matrix; an expired position hidden and then refreshed or turned unplaced.
4. **Seed script**: one emulator run that checks the Trip, both Interests with the expected colours, the confirmed Places and the allowlist merge, and that a second run stops. It uses the same fake Google matching as e2e, or stubbed confirmations.

Manual checks the build must do once against live Google, outside automated tests:

- Routes returns TRANSIT for a departure weeks ahead, inside its 100-day transit window.
- The phone bottom-sheet layout works on a real device.

## Out of Scope

- "Near me", live location, offline map tiles (offline tiles breach the Maps ToS).
- Browsing or searching Booking.com or Airbnb listings in the map; any Booking.com or Airbnb API; fetching listing pages.
- Members reviewing Places; fetching live ratings; showing Google names, addresses or photos. Stored Ratings are in scope (`docs/adr/0001-store-third-party-place-ratings.md`).
- Storing travel times anywhere beyond session memory.
- App-sent invite email; request-access flow; tracking whether an invitee has signed in.
- Ownership transfer or creator leave.
- Edit history beyond the last edit; tombstones for deletes; edit fields on the Trip doc.
- Server code: no Cloud Functions, no scheduled position sweep, no recursive-delete function.
- An admin screen or a second FireCMS setup.
- Overlap checks between booked Stays.
- Building anything in the cron dashboard app or reusing its design.

## Further Notes

- Glossary terms only: Trip, Place, Interest, Stay, Member, booked. Don't say venue, location, accommodation, tag, hotel, booking, collaborator or guest. "Owner" means the dashboard's single owner, used here only for the person who runs the seed and edits the allowlist.
- Read `docs/agents/runbook.md` before touching Firebase or the emulators.
- The Routes matrix has per-request element limits (625 in general, 100 for transit). Amsterdam is about 4 × 15 = 60 elements. If a Trip grows past the limit, the adapter must split the matrix into several requests. Ticket 12 doesn't cover this, so decide it during the build.
- Not verified: that WALK and BICYCLE bill as Essentials. Cost is expected at about $0 a month (around 160 elements per full recompute, against 10,000 free each month).
- Primary sources: research branches `research/trip-map-google-maps-platform` and `research/trip-map-booking-airbnb-links`, and the comparison prototype on `prototype/trip-stay-comparison` (`.scratch/trip-map/prototype/`, run with its `run.sh`).
