# Google Maps Platform for the Trip map page (static Next.js export)

Research for ticket `.scratch/trip-map/issues/01-google-maps-platform-for-a-static-page.md`.
Gathered 2026-11-29 from primary sources (Google developer docs, the Maps Platform pricing page, the
Maps Platform Terms of Service and Service Specific Terms). Facts only, no design.

Terms versions read:

- Maps Platform ToS (non-EEA), <https://cloud.google.com/maps-platform/terms>, last modified August 26, 2026.
- Service Specific Terms (SST, non-EEA), <https://cloud.google.com/maps-platform/terms/maps-service-terms>, last modified November 24, 2026.
- EEA Service Specific Terms, <https://cloud.google.com/terms/maps-platform/eea/maps-service-terms>, last modified October 28, 2026.
- EEA Places API Permitted Uses, <https://cloud.google.com/terms/maps-platform/eea-places-api-permitted-uses>, last modified June 4, 2025.

**Which terms apply depends on the billing account address, not on where the map shows.** The SST says: "These
Service Specific Terms apply to Customers who do not have a billing account address in the European Economic
Area. If your billing account address is within the European Economic Area, please see the (EEA) Service
Specific Terms." The JS route-matrix guide repeats that EEA terms apply from 8 July 2025
(<https://developers.google.com/maps/documentation/javascript/routes/get-a-route-matrix>). Check the billing
account's address before reading the ToS sections below. Amsterdam as the trip destination does not matter.
An EEA billing address does matter (see the EEA findings in section 5).

---

## 1. Maps JavaScript API in React 19 / Next 16 static export

### Loader / wrapper

- **`@vis.gl/react-google-maps`** is the React library on Google's "Open source libraries" page
  (<https://developers.google.com/maps/documentation/javascript/react-map>). Google's React codelab
  (<https://developers.google.com/codelabs/maps-platform/maps-platform-101-react-js>) and the samples
  (`rgm-basic-map`, `rgm-autocomplete`) use it. Google says the library is open source and **not covered by
  Google Maps Platform support, the SLA, or the Deprecation Policy**.
- npm (checked 2026-11-29): latest `1.10.2`. Peer deps: `react: '>=16.8.0 || ^19.0 || ^19.0.0-rc'`, so React 19 is supported.
- Components and hooks (Context7, `/visgl/react-google-maps`): `<APIProvider apiKey>` loads the Maps JS API.
  `<Map mapId colorScheme renderingType …>`, `<AdvancedMarker>`, `<Pin>`, and `useMapsLibrary('places' | 'routes' | …)`
  wrap `google.maps.importLibrary`.
- SSR: the library's SSR guide says to keep the map out of server rendering because the Maps API does not
  support SSR. In Next.js App Router, put the map in a `'use client'` component. This works with `output: 'export'`:
  the map only runs in the browser. No server is needed at request time.
- Lower-level alternative: `@googlemaps/js-api-loader` (npm latest `2.1.3`), which loads the API and calls `importLibrary`.

### Dark styling: Map ID vs JSON styles

- `MapOptions.styles` (JSON styling): "This feature is not available when using a map ID, or when using vector
  maps (use cloud-based maps styling instead)."
  (<https://developers.google.com/maps/documentation/javascript/reference/map>)
- `MapOptions.colorScheme`: `LIGHT` | `DARK` | `FOLLOW_SYSTEM`, default `LIGHT`. "This option can only be set
  when the map is initialized." To switch themes at runtime, re-create the map. vis.gl's `reuseMaps` caches
  map instances keyed on `mapId`, `colorScheme` and `renderingType`. Color scheme applies to `roadmap` and `terrain` map types only.
  (<https://developers.google.com/maps/documentation/javascript/mapcolorscheme>)
- Custom light **and** dark variants are set up in a cloud-based map style, linked to a Map ID in the Cloud
  console (<https://developers.google.com/maps/documentation/javascript/cloud-customization>).
- `Map.DEMO_MAP_ID` "can be used to try out features that require a map ID but which do not require cloud enablement".
  `mapId` "cannot be set or changed after a map is instantiated" (map reference above).
- No separate SKU or charge for Map IDs or cloud styling was found. A JS map load is billed as **Dynamic Maps**
  (billable event: "Successful map load"), with or without a Map ID
  (<https://developers.google.com/maps/billing-and-pricing/sku-details/maps.md.txt>).

### Advanced Markers coloured per category

- "Advanced markers requires a map ID. If the map ID is missing, advanced markers cannot load." `DEMO_MAP_ID`
  is fine for testing (<https://developers.google.com/maps/documentation/javascript/advanced-markers/start>).
  **Consequence: Advanced Markers rule out JSON `styles`. Dark mode must come from `colorScheme` and/or a cloud style on the Map ID.**
- Per-category colour: `PinElement` options `background`, `borderColor`, `glyphColor`, `glyphText`
  (<https://developers.google.com/maps/documentation/javascript/advanced-markers/basic-customization>).
  In React: `<AdvancedMarker position><Pin background=… borderColor=… glyphColor=… /></AdvancedMarker>`.
  Any custom HTML or SVG child also works as marker content.

## 2. Places API (New): Autocomplete + Place Details from the browser

### Browser usage

- Maps JS Places library: `AutocompleteSuggestion.fetchAutocompleteSuggestions({input, sessionToken, includedRegionCodes, locationBias/locationRestriction, …})`.
  Then `placePrediction.toPlace()`, then `place.fetchFields({fields:[…]})`. "Calling `fetchFields()` ends the autocomplete
  session." Use a fresh `AutocompleteSessionToken` per session.
  (<https://developers.google.com/maps/documentation/javascript/place-autocomplete-data>)
- The REST endpoints (`places.googleapis.com/v1/places:autocomplete`) also answer CORS preflight. An `OPTIONS`
  test on 2026-11-29 returned `access-control-allow-origin: <origin>` and
  `access-control-allow-headers: content-type,x-goog-api-key,x-goog-fieldmask`. Autocomplete returns 5 predictions max
  (<https://developers.google.com/maps/documentation/places/web-service/place-autocomplete>).

### Fields and SKUs (<https://developers.google.com/maps/billing-and-pricing/sku-details/places.md.txt>)

| Need | Maps JS field | SKU it triggers |
|---|---|---|
| place ID | `id` | Place Details Essentials (IDs Only) |
| coordinates | `location` | Place Details Essentials |
| address (optional) | `formattedAddress` | Place Details Essentials |
| name | `displayName` | **Place Details Pro** |
| Google Maps URL | `googleMapsUri` | **Place Details Pro** |

A request is billed at the highest SKU among the fields requested.

### Session-token pricing (<https://developers.google.com/maps/documentation/places/web-service/session-pricing.md.txt>)

- Session ends with **Essentials-only** Place Details (for example `location`): the first 12 Autocomplete
  requests bill as *Autocomplete Requests*, the 13th onward are free (*Session Usage*), plus one *Place Details Essentials*.
- Session ends with **IDs-only** Place Details: "equivalent to not using a session". Every Autocomplete request bills.
- Session ends with **any Pro/Enterprise field** (`displayName`, `googleMapsUri`): all Autocomplete requests are
  free. The Place Details call bills as **Place Details Enterprise + Atmosphere** "regardless of the fields requested".
- Abandoned session: each Autocomplete request bills as *Autocomplete Requests*.
- Ways to avoid Pro fields (fact, not design):
  - The prediction's own text (`placePrediction.text`, plus `structuredFormat` main/secondary text in REST)
    is returned by Autocomplete.
  - A Google Maps link can be built without an API call or key:
    `https://www.google.com/maps/search/?api=1&query=<name>&query_place_id=<PLACE_ID>`.
    "the query is only used if Google Maps cannot find the place ID"
    (<https://developers.google.com/maps/documentation/urls/get-started>).

## 3. Routes API `computeRouteMatrix` vs legacy Distance Matrix

- **Legacy is closed to new projects:** "As of October 2026, Distance Matrix API (Legacy) can no longer be enabled
  for new Google Cloud projects." Existing projects remain supported
  (<https://developers.google.com/maps/documentation/javascript/legacy/distancematrix>). In Maps JS,
  `DistanceMatrixService` is deprecated (Feb 25, 2026). Its replacement is `RouteMatrix`
  (<https://developers.google.com/maps/documentation/javascript/routes/route-matrix-js-migration>).
- **Travel modes** (REST `RouteTravelMode`): `DRIVE`, `BICYCLE`, `WALK`, `TWO_WHEELER` (motorised, distinct from
  `BICYCLE`), `TRUCK`, `TRANSIT`. Required notice: "`WALK`, `BICYCLE`, and `TWO_WHEELER` routes are in beta and might
  sometimes be missing clear sidewalks, pedestrian paths, or bicycling paths. **You must display this warning to the
  user** for all walking, bicycling, and two-wheel routes that you display in your app."
  (<https://developers.google.com/maps/documentation/routes/reference/rest/v2/RouteTravelMode>)
- **Netherlands coverage:** the Routes coverage page (<https://developers.google.com/maps/documentation/routes/coverage>)
  has no per-country walk/bicycle table. It lists only two-wheeler and toll coverage. No primary source says WALK or
  BICYCLE is unavailable in NL. Nothing found states NL support explicitly either. **Verify with one live request.**
  Per-pair failures come back as `condition: ROUTE_NOT_FOUND` or an element `status`/`error`.
- **Element limits:** origins × destinations ≤ **625** for non-transit. ≤ 100 for `TRANSIT` or `TRAFFIC_AWARE_OPTIMAL`.
  Up to 50 total origins+destinations when given as addresses or place IDs
  (<https://developers.google.com/maps/documentation/routes/compute_route_matrix>). One `travelMode` per request,
  so WALK and BICYCLE are separate requests. Quota: 3,000 matrix elements per minute
  (<https://developers.google.com/maps/documentation/javascript/usage-and-billing>).
- **Field mask is mandatory:** "If you don't specify a field mask, the methods return an error". Pass it as the
  `X-Goog-FieldMask` header or the `$fields`/`fields` URL param
  (<https://developers.google.com/maps/documentation/routes/choose_fields>). Example mask:
  `originIndex,destinationIndex,duration,distanceMeters,condition`. In Maps JS the `fields` property is required, for example
  `['durationMillis','distanceMeters','condition']`
  (<https://developers.google.com/maps/documentation/javascript/reference/route-matrix>).
- **From the browser with an API key:**
  1. Maps JS `RouteMatrix.computeRouteMatrix(request)` from `importLibrary('routes')`. No CORS issue. Origins/destinations
     accept `LatLngLiteral`, `Place`, place-resource-name strings, etc.
  2. REST `POST https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix` with `X-Goog-Api-Key` and
     `X-Goog-FieldMask`. A CORS preflight test (2026-11-29) returned `access-control-allow-origin` echoing the origin and
     `access-control-allow-headers: content-type,x-goog-api-key,x-goog-fieldmask`. Google's REST doc shows only curl and gRPC examples.
     It does not document browser use.

## 4. Pricing (per-SKU free caps, which replaced the $200 credit on March 1, 2025)

From <https://developers.google.com/maps/billing-and-pricing/pricing> (first paid tier = up to 100,000 events/month).

| SKU | Free / month | $ per 1,000 after |
|---|---|---|
| Dynamic Maps (JS map load) | 10,000 | 7.00 |
| Routes: Compute Route Matrix **Essentials** (per element) | 10,000 | 5.00 |
| Routes: Compute Route Matrix Pro | 5,000 | 10.00 |
| Routes: Compute Route Matrix Enterprise | 1,000 | 15.00 |
| Autocomplete Requests | 10,000 | 2.83 |
| Autocomplete Session Usage | unlimited | – |
| Place Details Essentials (IDs Only) | unlimited | – |
| Place Details Essentials | 10,000 | 5.00 |
| Place Details Pro | 5,000 | 17.00 |
| Place Details Enterprise + Atmosphere | 1,000 | 25.00 |

The pricing page itself does not state the March 2025 date or the credit change. Its per-SKU caps are the current model.

**Matrix SKU triggers** (<https://developers.google.com/maps/billing-and-pricing/sku-details/routes.md.txt>):
- Essentials: no Pro or Enterprise features.
- Pro: `routingPreference` TRAFFIC_AWARE / TRAFFIC_AWARE_OPTIMAL, or location modifiers (side of road, heading, vehicle stopover).
- Enterprise: two-wheeled vehicle routing, tolls, large vehicle.
- Each request is billed under one SKU, the highest-priced one whose features it uses.
- `routingPreference` only applies to DRIVE/TWO_WHEELER, so WALK and BICYCLE matrices should bill as **Essentials**.
  This is inferred: the SKU page does not name WALK or BICYCLE. `BICYCLE` is not the motorised two-wheeler mode.

**Estimate for 20 Places × 4 Stays × 2 modes** = 160 elements per full recompute.
- Essentials free cap: 10,000 elements/month, about **62 full recomputes/month at $0**.
- Past the cap: $0.80 per full recompute.
- One Stay only (20 × 2 = 40 elements): 250 views/month free.
- Map loads: 10,000/month free.
- Adding Places: ~20–30 Autocomplete sessions per trip, well inside free caps. Pro or Enterprise+Atmosphere details are
  within 5,000 / 1,000 free per month, and cost nothing at this volume either way.
- **Realistic owner-only usage: $0/month.**

## 5. Terms: what may be stored in Firestore, and for how long

Core rule, ToS §3.2.3(b), identical in the EEA ToS: "**No Caching.** Customer will not cache Google Maps Content
except as expressly permitted under the Maps Service Specific Terms." §3.2.3(a) bars storing or pre-fetching Google
Maps Content outside the services. It names "directions, distance matrix results" among things not to bulk download.

Express permissions in the SST that matter here:

| Content | Permission | Source |
|---|---|---|
| `place_id` (Places, Routes, Directions, Geolocation) | May be cached ("Google ID Caching"). **No time limit stated.** Places docs: place IDs "are exempt from the caching restrictions". Refresh them if they are more than 12 months old (refresh is free). | SST A.3 (non-EEA and EEA). <https://developers.google.com/maps/documentation/places/web-service/place-id> |
| lat/lng from Places API | Up to **30 consecutive calendar days**, then delete | SST B.15.3 (EEA B.15.4) |
| lat/lng from Routes API | Up to **30 consecutive calendar days**, then delete | SST B.20.3 (EEA B.20.2) |
| Route **duration / distance** from Routes API | **No caching permission at all** | SST B.20 |
| Distance Matrix (legacy) results | **No caching permission at all** | SST B.5 |

Contrast: Navigation Connect API (SST B.12.8) expressly allows caching "distance, duration, time, and estimated time of
arrival values for up to 30 consecutive calendar days". The Routes API section has no such clause. Durations from
Routes are therefore covered by the general no-caching rule.

**Verdict: "cache travel time per Stay–Place pair indefinitely" is NOT allowed.** Storing Routes API durations in
Firestore for any length of time is also not allowed: the Routes terms permit no duration caching, not even for 30
days. What may be stored:
- Place IDs, indefinitely (refresh after 12 months).
- Google-sourced lat/lng, ≤30 days.
- The owner's own data: Interest labels, notes, names the owner typed, and coordinates the owner entered, which are
  not Google Maps Content.

Travel times must be fetched live when shown. Holding them in page memory for the session is a gray area. The ToS
gives no explicit in-memory allowance, but this is ordinary use of a response and not "caching".

### Extra restrictions if the billing account is in the EEA

- EEA SST B.15.1 (Places): "Other than latitude, longitude, and place_id, Customer must not use Google Maps Content
  from the Places API **With any Map**." "With any Map" means "display Google Maps Content on, next to, or in a
  manner that is visually associated with any map, **including a Google Map**".
  - A Places-sourced `displayName` or `googleMapsUri` shown in pin labels or a list next to the map would breach this.
  - Lat/lng and place_id are exempt.
  - Places UI Kit is exempt (B.15.3).
- EEA B.15.2: non-lat/lng/place_id Places content may only be used for the listed Permitted Uses. These include
  "(1) facilitate address lookup and autocompletion functionalities" and "(4) enable users to associate tasks,
  notes, or reminders with specific named places within a … personal organization … functionality".
- EEA B.20.1 (Routes): "Customer may not use description or steps from the Routes API With any Map." Durations and
  distances are not restricted by this clause.
- EEA B.5.1 (Distance Matrix legacy): no addresses or steps With any Map.

## 6. Securing the browser key

From <https://developers.google.com/maps/api-security-best-practices>:

- "Always restrict your API keys with one type of application restrictions and one or more API restrictions."
- Application restriction for web: **Websites (HTTP referrer)**. Patterns such as `https://example.com` and
  `https://*.example.com`, with optional port. Always include the scheme. Paths are unreliable because browsers strip
  them cross-origin. Local `file://` loads fail referrer checks.
- For a Firebase Hosting app, the referrers are the `*.web.app` / `*.firebaseapp.com` / custom domain and `http://localhost:<port>` for dev.
  This is applied knowledge, not quoted.
- API restrictions: allow only the APIs used, here **Maps JavaScript API, Places API (New), Routes API**.
  "If you use Maps JavaScript API, always authorize it on your key." Library calls need their backing API too
  (for example the Places library needs Places API).
- Use separate keys per app. Disable unused APIs at the project level, because API restrictions apply only per key.
- Quotas: "apply appropriate per-minute, per-user quota limits" on client-side projects. Lower the per-API quotas in
  Cloud console > Google Maps Platform > Quotas. When a quota is hit "the service stops responding", which acts as a
  hard spend cap (<https://developers.google.com/maps/documentation/javascript/usage-and-billing>).
- Defaults per that page: map loads 30,000/min/project and 300/min/IP. Route matrix 3,000 elements/min.
- "You are financially responsible for charges caused by abuse of unrestricted API keys."
- Firebase App Check is supported for Maps JavaScript API and the Place class. This fits the existing Firebase setup.
  The security page lists no App Check support for Routes.

---

## Implications for the spec

1. **Stack:** `@vis.gl/react-google-maps` 1.10.x in a `'use client'` component. It works with React 19 and static export.
   Load the `places` and `routes` libraries with `useMapsLibrary`. No server code is needed.
2. **Styling:** Advanced Markers need a Map ID, which rules out JSON `styles`. Use `colorScheme` (fixed at map creation,
   so re-create the map on theme change). Optionally add a cloud style with dark/light variants on the Map ID.
   Per-Interest colours via `<Pin background borderColor glyphColor>`.
3. **Use Routes API (`RouteMatrix` in Maps JS)**, not legacy Distance Matrix, which new projects can no longer enable.
   Make one request per mode (WALK, BICYCLE). The UI **must show Google's beta warning** for walking and cycling routes.
   Confirm NL walk/bike coverage with a live request before committing.
4. **Do not persist travel times.** The spec must not store Routes durations or distances in Firestore, for any
   duration. Compute them live on page view or on Stay selection. 160 elements per full view is $0 up to ~62
   views/month, then $0.80/view. Computing per selected Stay (40 elements) stretches the free cap.
5. **Persist only:**
   - `placeId`, indefinitely.
   - Owner-entered data (Interest, owner-typed label, notes).
   - Google lat/lng only with a fetched-at timestamp, deleted or refreshed within 30 days. Alternatively, re-fetch
     `location` on load via Place Details Essentials (10k free/month).
   Owner-entered coordinates (for example a manually dropped pin) are the owner's own data.
6. **Place name / Maps link:**
   - Requesting `displayName`/`googleMapsUri` makes the session's Place Details bill as Enterprise+Atmosphere. That is
     still $0 at this volume.
   - Alternatively, take the name from the Autocomplete prediction or let the owner type it, and build the Maps link
     from `query_place_id`. This needs no API call.
   - If the billing account is in the EEA, Places-sourced names cannot appear next to the map at all. The spec should
     then use owner-typed names, which may be seeded from the prediction text under the address-lookup Permitted Use.
     The owner confirms the billing country.
7. **Key hygiene:**
   - One browser key restricted to the app's Hosting domains plus localhost, and to the three APIs.
   - Low per-API quotas as a spend cap.
   - A billing budget alert.
   - Consider App Check for Maps JS and Places.
