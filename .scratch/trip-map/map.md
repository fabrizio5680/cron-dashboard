# Map: Trip map page

Label: wayfinder:map

## Destination

A handoff-ready spec at `.scratch/trip-map/spec.md` for a standalone, owner-only trip map app, served from its own Firebase Hosting site in the same Firebase project (`cron-dashboard-fb5680`). It shows a full Google Map (real basemap, POIs and transit) with a Trip's Places coloured by Interest and candidate Stays from Booking.com/Airbnb links, plus walking, cycling and public-transport minutes from each Stay to the Places. Amsterdam is the first Trip and seed data. Building the app comes after this map, not as part of it.

## Notes

- Terms: Trip, Place, Interest, Stay (see `GLOSSARY.md`). Don't drift to venue/location/accommodation/tag.
- Grilling: one question per message, each with a recommended answer (owner's standing rule).
- Grilling tickets: call the `grilling` and `domain-modeling` skills. Prototype tickets: `prototype`. Research tickets: `research`, findings on a pushed `research/<name>` branch, never merged.
- Standalone app (2026-11-29 redraw): its own Hosting site in the same Firebase project, so it can share Auth and Firestore. It takes **no design from the cron dashboard**: no observatory theme, `DESIGN.md` or `PRODUCT.md`. It should look like a real Google Map with full information. Read `docs/agents/runbook.md` before touching Firebase.
- Charting decisions (2026-11-29, with owner):
  - Places and Stays live in Firestore and are added through a Google Places search box in the app. (Whether FireCMS stays as the fallback editor is reopened by the standalone redraw.)
  - Interests are owner-created, one per Place, global across Trips.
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
- [How the Stay paste works](issues/03-how-the-stay-paste-works.md): any link or none, with Booking.com and Airbnb dates and guests read from the URL; place by Places search or map tap; Airbnb defaults to approximate (±400 m) with a toggle; name required, total € optional; transit departs at 20:00 on the Stay's first evening.

## Not yet specified

- How the 15 seed Places get in (one-off script vs. paste into the page), and how their place IDs are resolved.
- How an Interest gets its colour (auto palette vs. owner-picked).
- How resolved Place positions are refreshed (the 30-day latitude/longitude limit) and how a wrong text-search match is corrected (owner drags the pin, or picks another result).
- A time-of-day picker for transit minutes (the default is 20:00 on the first evening, per How the Stay paste works).
- Marking one Stay as booked and what changes when one is.

## Out of scope

- "Near me", live location, offline map tiles (Google Maps does these; offline tiles breach Maps ToS).
- Browsing/searching Booking.com or Airbnb listings inside the map.
- Ranking or reviewing Places.
