# 01: Google Maps Platform for a static page

Type: research
Status: resolved
Blocked by: none

## Question

What Google Maps Platform pieces does an owner-only, static-export Next.js page (browser-only, no server) need, and what do they cost and allow?

- Maps JavaScript API in React 19 / Next 16 static export: recommended loader or wrapper (e.g. `@vis.gl/react-google-maps`), dark map styling (cloud Map ID vs. JSON styles), Advanced Markers coloured per Interest.
- Places API (New) Autocomplete / Place Details from the browser: fields needed (place ID, name, location, Maps URL), session pricing.
- Routes API `computeRouteMatrix` (or legacy Distance Matrix): is WALK and BICYCLE supported in Amsterdam; element limits per request; can it be called from the browser with an API key.
- Pricing after the March 2025 free-tier change: free monthly calls per SKU, expected cost for ~20 Places × ~4 Stays × 2 modes.
- Terms of service: may travel times be stored in Firestore, and for how long? May coordinates be stored, or only place IDs? This may reverse the "cache per Stay–Place pair" decision.
- Securing a browser key: HTTP referrer and API restrictions, quotas.

## Answer

Findings: branch `research/trip-map-google-maps-platform` (commit `688851c`), file `research/trip-map-google-maps-platform.md`. Local only: the push was refused with HTTP 403, so the owner needs to push it.

- **Travel times can't be cached.** ToS §3.2.3(b) and SST §20.3 let Routes results keep only latitude/longitude, for at most 30 days. So walk and cycle minutes must be computed live each time they're shown. This reverses the charting decision "cached per Stay–Place pair".
- **What may be stored**: place IDs indefinitely (refresh after 12 months is recommended), Google-sourced latitude/longitude for at most 30 days, and owner-entered data (names, notes, Interest, coordinates the owner typed or dragged) with no limit.
- **EEA billing**: if the Cloud billing account is in the EEA, Places content other than latitude/longitude and place_id must not appear with any map. That means Place and Stay names shown on the page should be owner-entered, not Places `displayName`. Billing country still to be confirmed.
- **Map**: `@vis.gl/react-google-maps` 1.10.2 in a `'use client'` component works with static export. Advanced Markers need a Map ID, which rules out JSON styles. Dark mode is set with `colorScheme` at map creation or a cloud style. Use `<Pin>` colours per Interest.
- **Routes**: `RouteMatrix.computeRouteMatrix` in Maps JS, or REST, which allows calls from the browser. Up to 625 elements per request, one mode per request, and a field mask is required. WALK and BICYCLE are **beta**, so a warning must be shown to users. Netherlands coverage is not yet confirmed live. Legacy Distance Matrix can't be enabled on new projects.
- **Places**: `id` and `location` are Essentials. `displayName` and `googleMapsUri` are Pro and turn the session into an Enterprise charge. Build "Open in Google Maps" for free from `query_place_id`.
- **Cost**: 160 elements per full recompute, against 10,000 free per month. Owner-only use comes to about $0 a month.
- **Key**: restrict it by referrer (Hosting domains and localhost) and to the Maps JS, Places (New) and Routes APIs. Low quotas cap spending, and App Check is optional.
- **Not verified**: that WALK and BICYCLE bill as Essentials, and live Netherlands coverage.
