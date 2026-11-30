# Map: Trip map page

Label: wayfinder:map

## Destination

A handoff-ready spec at `.scratch/trip-map/spec.md` for a standalone trip map app, used by the owner and the Members they invite to shared Trips, served from its own Firebase Hosting site in the same Firebase project (`cron-dashboard-fb5680`). It shows a full Google Map (real basemap, POIs and transit) with a Trip's Places coloured by Interest and candidate Stays from Booking.com/Airbnb links, plus walking, cycling and public-transport minutes from each Stay to the Places. Amsterdam is the first Trip and seed data. Building the app comes after this map, not as part of it.

## Notes

- Terms: Trip, Place, Interest, Stay, Member (see `GLOSSARY.md`). Don't drift to venue/location/accommodation/tag.
- Grilling: one question per message, each with a recommended answer (owner's standing rule).
- Grilling tickets: call the `grilling` and `domain-modeling` skills. Prototype tickets: `prototype`. Research tickets: `research`, findings on a pushed `research/<name>` branch, never merged.
- Standalone app (2026-11-29 redraw): its own Hosting site in the same Firebase project, so it can share Auth and Firestore. It takes **no design from the cron dashboard**: no observatory theme, `DESIGN.md` or `PRODUCT.md`. It should look like a real Google Map with full information. Read `docs/agents/runbook.md` before touching Firebase.
- Charting decisions (2026-11-29, with owner):
  - Places and Stays live in Firestore and are added in the app; there's no admin screen (see Where the standalone app lives).
  - Interests are Member-created, one per Place, and belong to a Trip (copyable into a new Trip). This replaced "global across Trips" when Trips became shared.
  - "Relative distance" means walking, cycling and public-transport minutes (Google Routes), computed live (Google ToS bans caching durations, see ticket 01).
  - A Stay is owner-entered (optional link from any site), not an in-map listing search; see How the Stay paste works.
  - Seed: 15 Amsterdam Places, each with a free-text note. Coffeeshop: Rookies, Original Dampkring, Siberië, Abraxas, Family First, Jolly Joker, Green Place, Grey Area, 1e Hulp, Boerejongens, Prix d'Ami, Barney's Coffeeshop. Smoker-friendly bar: Barney's Uptown, Kashmir Lounge, Café Hill Street Blues (note: reconfirm smoking). Unranked; owner endorses none.
  - Planning-first, usable on phone; each Place links "Open in Google Maps".

## Decisions so far

<!-- one line per closed ticket: [title](issues/NN-slug.md): gist -->

- [What a Booking.com or Airbnb link can give us](issues/02-what-a-booking-or-airbnb-link-can-give-us.md): no API access and no page fetching (ToS); the URL gives dates and guests only, the owner types the name and price, and the pin comes from Places search or a drag; Airbnb positions are ±800 m, so flag precision.
- [Google Maps Platform for a static page](issues/01-google-maps-platform-for-a-static-page.md): `@vis.gl/react-google-maps` with a Map ID; Routes matrix live in the browser (walk and cycle are beta and need a warning); travel times can't be cached, place IDs can, latitude/longitude for at most 30 days; under EEA billing, shown names must be owner-entered; about $0 a month.
- [Provision a Maps key and Map ID](issues/06-provision-a-maps-key-and-map-id.md): the key and Map ID are in `cron-dashboard-fb5680`, stored in `~/.config/trip-map/maps.env`; Amsterdam walk, cycle and transit are confirmed; billing is EEA. An allowed-website pattern with `:*` gives a false `ACCESS_DENIED`, so use `http://localhost/*`.
- [How a Stay comparison looks](issues/04-how-a-stay-comparison-looks.md): a Google Maps-style side panel ranks Stays by Places within 15′ (walk, cycle or transit), and the selected Stay labels the pins with minutes; tapping a Place opens a card with minutes from every Stay in all modes, plus Open in Google Maps. The matrix drawer was rejected.
- [How the Stay paste works](issues/03-how-the-stay-paste-works.md): any link or none, with Booking.com and Airbnb dates and guests read from the URL; place by Places search or map tap; Airbnb defaults to approximate (±400 m) with a toggle; name required, total € optional; transit departure is now set by How a Member picks the transit departure time.
- [Where the standalone app lives](issues/07-where-the-standalone-app-lives.md): a `trip/` folder in this repo; Vite + React + TS with `@vis.gl/react-google-maps`; named Firestore database `trip-map` with `firebase/trip.rules`; Hosting site `trip-map-fb5680`; multiple Google users with shared Trips (equal Members, only the creator deletes, an allowlist for creating Trips, "added by" on everything); no admin screen.
- [Data model and Firestore rules](issues/05-data-model-and-firestore-rules.md): `trips/{tripId}` with a lowercased `memberEmails` list and subcollections for Places, Stays and Interests; any Member adds emails, only the creator removes one or deletes the Trip (children first); allowlist at `config/tripCreators`, readable only by those on it; `addedBy` is fixed to the caller; Google-sourced positions carry `positionSource` and `positionFetchedAt`; Stay source is derived from the link; Interests in use can't be deleted.
- [How the seed Places get in](issues/08-how-the-seed-places-get-in.md): a one-off Admin SDK script `trip/scripts/seed-amsterdam.mjs`, run as the owner, writes the Trip, both Interests, the 15 Places and the allowlist entry; Places Text Search with a Places-only server key, with y/n review of each match before writing; emulator by default, `--prod` asks to confirm; Interest colours follow How an Interest gets its colour.
- [How an Interest gets its colour](issues/09-how-an-interest-gets-its-colour.md): auto-picked from an 8-colour palette (green, purple, blue, orange, teal, magenta, brown, indigo; no red or grey), changeable by any Member; every pin shows the initials of up to 2 words (Cannabis café → CC); the auto-pick avoids a same-colour, same-initials clash and otherwise takes the least-used colour; `trip/src/interests/colour.ts` is shared by the app and the seed; rules allow only palette hexes; copies keep their colour.
- [How Google positions are refreshed and corrected](issues/10-how-google-positions-are-refreshed-and-corrected.md): when a Trip opens, Google-sourced positions older than 25 days are refreshed with a Place Details request for `id,location`; past 30 days the pin is hidden, and if the refresh fails the position is deleted and the item shows as unplaced (no server sweep, and a Trip nobody opens keeps stale values until its next open); a wrong match is fixed with Change place, a drag nudges the pin to `'member'` and keeps `googlePlaceId`, and "Not on Google" removes it.
- [How Membership works over a Trip's life](issues/11-membership-lifecycle.md): adding an email is the invite (no mail; the Trip appears at next sign-in, plus Copy invite link); any non-creator Member can Leave Trip (removing only their own email); a departed Member's items stay and show "added by ana (left)"; a non-Member sees a no-access screen with their email and Switch Google account, and it reveals nothing about the Trip; only the creator removes emails, typos included; all of this sits in a Members sheet in the Trip menu.
- [How a Member picks the transit departure time](issues/12-transit-departure-time.md): one weekday and time for all Stays, defaulting to the Trip start date's weekday at 20:00; saved per device; set from the "🚆 Transit · Sat 20:00 ▾" chip; closing the picker reruns only the transit matrix, memoised for the session, with the next matching date on or after today.
- [What edit history Places and Stays keep](issues/13-edit-history.md): last edit only, as `editedBy` and `editedAt` on Places, Stays and Interests, with the rules fixing the editor to the caller; Member actions count (including drag, Change place and Not on Google), but the Trip-open position refresh doesn't, and has its own rule path; shown as one footer line, "Added by ana · edited by marco, 2 days ago"; nothing on the Trip doc, and deletes leave no trace.
- [What changes when a Stay is booked](issues/14-booked-stay.md): `booked: true` on the Stay, set or cleared by any Member as a normal edit; several Stays per Trip can be booked, with no overlap check; booked Stays are listed first by check-in, and the rest are dimmed in a collapsed "Not booked (n)" section; the default selected Stay is the booked one covering today, or the next upcoming one.

## Not yet specified

<!-- empty: the last fog graduated on 2026-11-29 into How Membership works over a Trip's life, How a Member picks the transit departure time, What edit history Places and Stays keep, and What changes when a Stay is booked -->

## Out of scope

- "Near me", live location, offline map tiles (Google Maps does these; offline tiles breach Maps ToS).
- Browsing/searching Booking.com or Airbnb listings inside the map.
- Ranking or reviewing Places.
