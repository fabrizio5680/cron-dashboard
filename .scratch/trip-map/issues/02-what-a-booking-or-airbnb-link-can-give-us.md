# 02: What a Booking.com or Airbnb link can give us

Type: research
Status: resolved
Blocked by: none

## Question

When the owner pastes a Booking.com or Airbnb listing link, what can a private, static web app get from it, and how?

- Is there any public, partner or affiliate API (Booking.com Demand/Affiliate API, Airbnb) a private individual can actually get access to? Requirements and approval reality.
- What does the URL itself carry (hotel slug, listing ID, check-in/out, guests)?
- What does the listing page expose publicly (Open Graph tags, JSON-LD with name, price, geo)? Does fetching it need a server (CORS, bot protection), e.g. a Firebase Cloud Function, and does doing so breach their terms?
- How imprecise are Airbnb's public locations before booking (radius), and does Booking.com give exact coordinates?
- Fallbacks: oEmbed, share-sheet text, or the owner typing the address and a Places search placing the pin.

## Answer

Findings: branch `research/trip-map-booking-airbnb-links` (commit `62a9dd7`), file `research/trip-map-booking-airbnb-links.md`. Local only: the push was refused with HTTP 403, so the owner needs to push it.

- **APIs**: neither is available to a private individual. Booking.com's Demand API needs Managed Affiliate Partner status and a contract. Airbnb's API is closed to new access requests.
- **URL contents**: a Booking.com URL gives `/hotel/<cc>/<slug>`, `checkin`/`checkout`, `group_adults` and `selected_currency`. An Airbnb URL gives `/rooms/<id>`, `check_in`/`check_out`, `adults` and `currency`. Neither URL has a price or coordinates. Short share links can't be parsed offline.
- **Fetching the listing page is not allowed.** Both sites' terms ban automated fetching, even for personal use, and Booking.com sits behind an AWS WAF challenge. No CORS either, so a browser fetch is impossible without a server. Treat this as a hard no.
- **Airbnb position**: approximate before booking, up to about 800 m off (about 10 minutes on foot). Booking.com coordinates were not verifiable.
- **Compliant path**: parse the URL in the browser for dates and guests, have the owner type the name and price, and place the pin by Google Places search or by dragging it. Store a precision flag (exact or approximate) on each Stay. Google allows storing place IDs indefinitely, but cached latitude/longitude only for 30 days.
