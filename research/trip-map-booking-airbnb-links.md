# What a Booking.com or Airbnb link can give the trip map

Research for `.scratch/trip-map/issues/02-what-a-booking-or-airbnb-link-can-give-us.md`.
Gathered 2026-11-29. Live probes were run with `curl` from one Linux host with a desktop Chrome user agent. They were one-off manual requests, made to see what the markup holds, and are not a proposed implementation.

## 1. APIs a private individual could get

**Booking.com Demand API: not realistically available.**

- The prerequisites page lists "Registered as a Booking.com **Managed** Affiliate Partner" and "Access to Partner Centre (provided by your Booking.com Account Manager after signing the agreed contract)". You then generate an API key and `X-Affiliate-Id` there. Source: [Demand API prerequisites](https://developers.booking.com/demand/docs/getting-started/prerequisites).
- The [Demand API landing page](https://developers.booking.com/demand) is addressed to "Managed Affiliate Partners" and Content Partners. No self-serve signup path appears in the docs.
- A Managed Affiliate Partner has an account manager and a signed contract. That is a business relationship, not something a personal app gets.
- The open [Affiliate Partner Programme](https://www.booking.com/affiliate-program/v2/index.html) is a different thing. Registration is free and runs through affiliate networks (CJ, chosen by region). It offers "links, banners, and other easy-to-use tools". The page does not promise API access. Third-party listings such as [Awin](https://www.awin.com/us/advertisers/partner/booking.com) suggest that approval needs a public website with traffic to promote. A private, owner-only app does not have that.

**Airbnb: no public API.**

- The [Airbnb API Terms](https://www.airbnb.com/terms/api) (last updated 2025-10-15) are "a legally binding agreement between your organization and Airbnb". Joining needs "successfully completing Airbnb's data security review". Scopes are granted "at Airbnb's sole and absolute discretion".
- The [airbnb.com/partner](https://www.airbnb.com/partner) page is rendered by JavaScript, so its text could not be read here. Several secondary sources quote it as saying "At this time, we are not accepting new access requests for our API". Examples: [BNBCalc](https://www.bnbcalc.com/help/articles/does-airbnb-have-an-api), [Hospitable](https://hospitable.com/airbnb-partnerships) and an [Airbnb community thread](https://community.withairbnb.com/t5/Help-with-your-business/Request-for-Direct-API-Access-for-AI-Enhanced-Guest/m-p/2181710).
- Access is for PMS and channel-manager software companies. Individuals cannot apply.

**Verdict: neither API is available to this project.**

## 2. What the URL itself carries

These shapes come from the sites' own sitemaps and from a live request. Booking.com does not publicly document its web deep-link query parameters. The Demand API uses its own JSON fields instead ([Demand API spec](https://developers.booking.com/demand/docs/open-api/3.1/demand-api)).

**Booking.com**

```
https://www.booking.com/hotel/<cc>/<slug>.<lang>.html?checkin=YYYY-MM-DD&checkout=YYYY-MM-DD&group_adults=2&group_children=0&no_rooms=1&selected_currency=EUR&aid=...&...
e.g. https://www.booking.com/hotel/th/white-house-36-vintage-home.ar.html      (from sitembk-hotel-1-ar.0007.xml.gz)
     https://www.booking.com/hotel/gb/the-savoy.en-gb.html?checkin=2027-03-01&checkout=2027-03-04&group_adults=2&no_rooms=1&selected_currency=EUR
```

- **In the path:** the country code (`gb`) and a human-readable hotel slug (`the-savoy`). The language suffix (`.en-gb`) is optional. The URL holds no numeric hotel ID. The slug is a usable stable key and a weak name hint, for example "the-savoy" becomes "The Savoy".
- **In the query, when the link was copied from a search:** `checkin`, `checkout`, `group_adults`, `group_children`, `no_rooms`, and sometimes `selected_currency`. Links often also carry tracking parameters such as `aid`, `label`, `sid`, `srpvid` and `ucfs`.
- **No price and no coordinates.**
- **App shares:** the app's share sheet gives a short link instead of the full URL. This was not verified here. A short link has to be expanded with a request, so it carries nothing parseable on its own.

**Airbnb**

```
https://www.airbnb.<tld>/rooms/<numeric id>?check_in=YYYY-MM-DD&check_out=YYYY-MM-DD&adults=2&children=0&infants=0&pets=0&currency=EUR&source_impression_id=...&...
e.g. https://www.airbnb.com/rooms/831806222069482053      (from sitemap-homes-urls-10.xml.gz)
```

- **In the path:** a numeric listing ID (18 digits for newer listings). It is the stable key, and it is the same across all ccTLDs (`airbnb.co.uk`, `airbnb.it` and so on).
- **In the query, when copied from search:** `check_in`, `check_out`, `adults`, `children`, `infants`, `pets` and optionally `currency`. A live page served with these parameters echoed them back in its `canonical_url` state.
- **No name, no price and no coordinates in the URL.**
- **App shares:** the app's share sheet tends to give a short link instead. This was not verified here. As with Booking.com, it needs a request to expand.

**Verdict: the URL alone gives a stable ID or slug, the dates and the guest count. It gives no price and no coordinates. Parsing it needs no network access.**

## 3. What the listing page exposes, and whether a browser can fetch it

### Airbnb `/rooms/<id>` (probed 2026-11-29)

A plain `curl` GET returned HTTP 200 with about 640 KB of server-rendered HTML. No challenge page appeared on these few requests.

- **Open Graph tags are present.** `og:title` is a summary line, for example `Villa in Mutxamel · ★4.98 · 6 bedrooms · 12 beds · 6.5 baths`. The page also has `og:description` (the listing title), `og:image`, `og:url` and `og:type=airbedandbreakfast:listing`. `twitter:title` adds the locality and region.
- **JSON-LD is present,** as `@type: VacationRental`. It holds `name`, `description`, `image[]`, `latitude`, `longitude`, `address.addressLocality`, `aggregateRating` and `containsPlace.occupancy`. It has **no `offers` or price**.
- **Embedded state:** the page's JSON includes `"latitude":38.4409,"longitude":-0.4377,"isExactLocation":true` in the location section. `structuredDisplayPrice` was `null` in the server-rendered HTML even when dates and a currency were in the URL. The page loads the price afterwards with a client-side API call.
- **CORS:** the response carried **no `Access-Control-Allow-Origin`** header, even when sent an `Origin` header. A `fetch()` from the owner's browser at `*.web.app` will therefore fail. Reading the page needs a server-side hop, such as a Cloud Function. The app has no Cloud Function today.

### Booking.com `/hotel/...` (probed 2026-11-29)

- A plain `curl` GET returned **HTTP 202 with a 3.9 KB AWS WAF JavaScript challenge page**. It contained `window.awsWafCookieDomainList = ['booking.com']` and challenge-token code. It did not return the hotel page. Anthropic's WebFetch tool also got an empty body.
- So **no Open Graph or JSON-LD could be observed** without solving a bot challenge, which is the circumvention the terms forbid (see below). This research cannot state from observation whether the page carries `Hotel` JSON-LD or coordinates. Booking's own map uses coordinates, so the browser receives them somewhere, but they are behind the challenge.
- **No CORS header** was returned either.

### Terms of service and robots.txt

**Airbnb Terms of Service** ([help article 2908](https://www.airbnb.com/help/article/2908), "Last Updated: February 5, 2026"):

- Platform Rules, under "Do not scrape, hack, reverse engineer, compromise or impair the Airbnb Platform", state: "Do not use bots, crawlers, scrapers, or other automated means to access or collect data or other content from or otherwise interact with the Airbnb Platform". The same rules forbid circumventing "any security or technological measure".
- The content licence covers "access and view the Platform Content … solely for your personal and non-commercial use".
- Personal use does not exempt the bot clause. It bans automated access regardless of purpose.

**Airbnb robots.txt** ([airbnb.com/robots.txt](https://www.airbnb.com/robots.txt)):

- The `User-agent: *` group does **not** disallow `/rooms/<id>` itself. It disallows sub-pages: `/rooms/*/location`, `/rooms/*/photos`, `/rooms/*/reviews`, `/rooms/*/description`, `/rooms/*/amenities` and others. It also disallows `/book/`, `/api/v3/LandingPageStaysQuery` and `/s/*/*`.
- Named AI crawlers, such as `GPTBot` and `ClaudeBot`, are blocked more broadly.
- robots.txt is crawler etiquette. The ToS is the binding contract.

**Booking.com Customer Terms of Service** ([booking.com/content/terms.html](https://www.booking.com/content/terms.html), version "Updated August 25, 2025"):

- A notice says a new version takes effect **2026-12-10**.
- §A15.2: "Whether or not you have a commercial purpose, you're not allowed to access, monitor, copy, scrape/crawl, download, reproduce…" anything on the Platform by automated means "without the prior, express written permission of Booking.com". It also says "Booking.com does not authorize the use of automated means or automated assistants".
- §A15.3: Booking will block anyone "using any device or software to gather prices or other information".
- §A18.3 and §A20.1(iv) keep court remedies open specifically for "unauthorized use of automated means".
- The new version's §A15.2, as found in the page's string table, reads "for any commercial purpose". That would narrow the clause. However, the version in force today, and §A15.3, still cover a personal tool. **Not verified:** which wording ends up in force after 2026-12-10.

**Booking.com robots.txt** ([booking.com/robots.txt](https://www.booking.com/robots.txt)):

- The `User-agent: *` group does **not** disallow `/hotel/<cc>/<slug>.html`.
- It disallows `/hotelsonmap.*.json`, `/markers_on_map`, `/fragment.*`, `/book.html`, `/asapi/*` and `/*?*no_scraping_cache_key=`.

**Plain verdict:** robots.txt alone does not forbid fetching the main listing page on either site. Both sites' **Terms of Service do forbid** automated fetching and extraction of listing content. Airbnb bans "bots, crawlers, scrapers, or other automated means". Booking.com bans it "whether or not you have a commercial purpose" (current terms). A Cloud Function that fetches a pasted URL and parses its JSON-LD is an automated means of collecting data, so it **breaches both ToS** however small or personal the use. On Booking.com it also requires defeating an AWS WAF challenge, which is circumvention under both sets of terms. The practical risk to a single owner is low but not zero: account or IP blocking. The spec should treat page fetching as **not allowed**.

## 4. Location precision

**Airbnb, before booking:**

- Hosts choose "general" or "specific" location.
- General is the **default**. It shows a radius "within about a half mile (less than 1 kilometer) of the street address". Source: [Airbnb Resource Center, "Setting expectations with an accurate location"](https://www.airbnb.com/resources/hosting-homes/a/setting-expectations-with-an-accurate-location-491), dated 2025-12-16.
- With specific location on, the same page says the pin "points toward the nearest cross streets without marking the exact spot".
- [Help article 2141](https://www.airbnb.com/help/article/2141) says that with precise location on, the pin points "to its exact location", but "the numerical street address will not be shared until the guest's reservation is confirmed". With it off, guests see "a small circle surrounded by a shaded circle. The shaded circle obscures the exact location".
- The two official pages differ on how exact "specific" is. Plan for **cross-street precision at best**.
- In the page data, the probe of 9 listings found `isExactLocation:false` on 5 and `true` on 4. Coordinates have 4–5 decimal places. Example: `-33.02763,-71.54544,isExactLocation:false`. The decimals look precise, but for `false` listings the point is an obfuscated centre, not the home.
- **Practical error for walking and cycling minutes:** up to about 800 m for general-location listings, which the probe suggests are the majority. That is roughly 10 minutes of walking or 3 minutes of cycling. For specific-location listings the error is around a block.

**Booking.com:**

- Hotels and most properties have a public street address on the page, and Booking's map pins the property.
- Exact coordinates **could not be verified** here, because the page is behind the WAF challenge.
- The Demand API returns accommodation location data to partners, but that path is closed to this project (section 1).
- Some Booking.com private-host apartments only show the full address after booking. Not verified here.

## 5. Fallbacks that stay inside the terms

- **oEmbed:** Airbnb has no oEmbed discovery `<link>` on listing pages. `https://www.airbnb.com/oembed?url=…` returned 301, not an oEmbed document. Booking.com publishes no oEmbed endpoint, and its robots.txt disallows `/affiliatewidget`. **Neither site offers oEmbed.**
- **Share-sheet text:** the app share sheets give a title line plus a short link. The link needs expanding by request, and the text has no price or position. This was not verified on a device. At most it gives a name hint the owner can edit.
- **Owner types or pastes the name or address, and Google Places places the pin.** This is compliant and works on both sites. The flow is:
  1. Parse the pasted URL locally for the ID or slug, the dates and the guests.
  2. Pre-fill a name guess from the Booking.com slug.
  3. The owner confirms the name and price by hand, reading them off the page they already have open.
  4. The owner picks the place from Google Places Autocomplete.

  For Booking.com hotels, the hotel's own name usually resolves to an exact Google place. For Airbnb, the owner can only type the neighbourhood or cross streets Airbnb shows, so the pin carries the same up-to-1 km uncertainty as above.

  Google's [Places API policies](https://developers.google.com/maps/documentation/places/web-service/policies) allow storing **place IDs indefinitely**. Latitude and longitude may be cached "for up to 30 consecutive calendar days, after which you must delete the cached coordinates". Google attribution must be shown.

  Coordinates that the owner sets by hand, for example by dragging a pin, are the owner's own data and carry no such limit.

## Implications for the spec

1. **No API.** Do not plan on the Booking.com Demand API or an Airbnb API. Neither is available to a private individual.
2. **No fetching listing pages,** whether from the browser or a Cloud Function. Browser fetches fail on CORS anyway. Server fetching breaches both sites' ToS, and on Booking.com it meets an AWS WAF bot challenge. Keep the app's "no server code" property.
3. **Parse the URL client-side only.** Store the canonical link back, without tracking parameters. Use the provider plus the ID or slug as the Stay's dedupe key. Pre-fill check-in, check-out and guests from the query. Pre-fill a name guess from the Booking.com slug.
4. **The owner enters the price by hand,** since price is in neither URL. Store the price with its currency, and with the dates it was quoted for.
5. **Position comes from the owner,** through a Places search or by dropping and dragging a pin. Model the precision explicitly, for example `exact` or `approximate`. Show approximate Airbnb Stays as a circle about 800 m across. Show their walking and cycling minutes as a range or with a "±" marker.
6. **If you use Google Places,** store the `place_id` permanently. Re-resolve coordinates within 30 days, or store owner-confirmed coordinates instead. Show Google attribution.
7. **Short share links** (Airbnb `/l/…`, Booking.com short links) cannot be parsed offline. Ask the owner to paste the full URL from the browser address bar, or accept that the ID will be missing.
