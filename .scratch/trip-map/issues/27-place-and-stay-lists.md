# 27: Place and Stay lists, and Ratings

Status: resolved
Blocked by: none
Spec: `.scratch/trip-map/spec.md` (this ticket changes it; decided with the owner on 2026-11-30)
Decisions: `GLOSSARY.md` (Listing, Rating), `docs/adr/0001-store-third-party-place-ratings.md`

**What to build:** every Place and Stay on the map is also in a list, and choosing a row focuses the map and opens its popup. Places carry a Rating that the Place list can sort by.

**Layout**
- Desktop (over 640px): a full-height left column holds the bar (Add Place, Add Stay, Interest chips, "Not on the map"), then the Stay list, then the Place list. The map fills the rest of the screen, so a focused pin lands in visible map.
- Mobile (640px or less): the map is on top, with a bottom sheet holding the same content. The sheet has two heights, peek (a handle and the chips) and half, toggled by tapping the handle. Choosing a row drops it to peek. A pin tap does not move it.
- Add Place, Add Stay, Fix position, the Trip menu and its sheets replace the lists while open, as they replace the panel today. On mobile, opening one raises the sheet to half.

**Stay list:** this is the existing comparison panel: booked Stays first, then the rest ranked by minutes. Choosing a Stay selects it (as today), focuses the map on it and opens its popup.

**Place list**
- Shows only the Places whose pins are on the map. It follows the Interest chips, and Places with no shown position stay out (they keep showing under "Not on the map").
- Each row shows the Interest glyph, the name, the minutes from the selected Stay (the pin label) and the Rating score.
- A three-way sort sits above it: A–Z, Rating, Minutes.
  - The default is Minutes when there is a selected Stay, A–Z otherwise.
  - Minutes is disabled while the Trip has no placed Stay.
  - Places with no value sort last, and ties fall back to A–Z.
  - The choice is remembered per Trip on the device, like the transit departure (`comparison/departure.ts` `saveDeparture`), and is never written to Firestore.

**Focus:** choosing a row pans the map so the pin is centred, zooms to max(current, 16), then opens the same popup a pin tap opens. When a popup is open, whether from a row or a pin tap, its row is highlighted and scrolled into view.

**Rating**
- An optional Place field: `rating: { score: number (0–5), count: integer ≥ 0, source: string (non-empty), takenOn: "YYYY-MM" }`.
- `firebase/trip.rules` `validPlace` and the Place field lists allow it and check its shape.
- The Place card shows it as "4.6 · 3,246 reviews · Google via Wanderlog, Nov 2026".
- The Place edit form edits or clears it.
- The stored-fields comment in `trip/src/places/places.ts` changes to point at the ADR.

**Seed and backfill**
- `trip/scripts/seed-amsterdam.mjs` carries each venue's Rating.
- A one-off script, `trip/scripts/backfill-ratings.mjs`, sets `rating` on the existing Places of the owner's Trip named Amsterdam, matched by typed name.
  - It changes no other field: no `editedBy` or `editedAt` either, since it's a data import.
  - Like the seed, it defaults to the emulator. With `--prod` it uses ADC, refuses if `GOOGLE_APPLICATION_CREDENTIALS` is set, and asks y/n before writing.
  - It reports any name it couldn't match.
- Ratings from the owner's catalogue (`/home/ubuntu/amsterdam_venue_catalogue.html`, 29 Nov 2026). `takenOn` is `2026-11` unless stated otherwise:

| Place | score | count | source |
|---|---|---|---|
| The Rookies | 4.6 | 3246 | Google via Wanderlog |
| Original Dampkring | 4.4 | 4328 | Google via Wanderlog |
| Siberië | 4.7 | 2264 | Google via Wanderlog |
| Abraxas | 4.6 | 6287 | Google via Wanderlog |
| Family First | 4.5 | 887 | Google via Wanderlog |
| Barney's Uptown | 4.6 | 1821 | Google via Wanderlog |
| Kashmir Lounge | 4.4 | 1164 | Google via Wanderlog |
| Café Hill Street Blues | 4.6 | 4086 | Google via Wanderlog |
| Jolly Joker | 4.4 | 1831 | Google via Verdex (takenOn `2026-09`) |
| Green Place Nieuwmarkt | 4.3 | 1425 | Google via Wanderlog |
| Green Place Haarlemmerstraat | 4.6 | 13 | Greenmeister |
| Grey Area | 4.6 | 4204 | Google via Wanderlog |
| 1e Hulp | 4.1 | 16 | Greenmeister |
| Boerejongens Centrum | 4.5 | 5818 | Google via Wanderlog |
| Prix d'Ami | 4.4 | 10905 | Google via Wanderlog |
| Het Ballonnetje | 4.6 | 1031 | Google via Wanderlog |
| Terps Army Centrum | 4.7 | 1735 | Google via Wanderlog |
| Terps Army 2 | 4.6 | 1641 | Google via Wanderlog |
| Bagheera | 4.5 | 960 | Google via Wanderlog |
| The Plug Utopia | 4.4 | 1098 | Google via Wanderlog |
| Tweede Kamer | 4.5 | 1176 | Google via Wanderlog |
| Barney's Coffeeshop | 4.6 | 5136 | Google via Wanderlog |

**Checks**
- [x] A pure sort module (`placeOrder`, or similar) and its Vitest: each of the three orders, empty values last, ties A–Z, and the default choice
- [x] Rules tests: a valid Rating is accepted; a bad shape is denied (score > 5, a missing source, a non-integer count); clearing it is allowed
- [x] Seed test updated; a backfill test under the emulator (it matches, reports unmatched names, and leaves other fields alone)
- [x] e2e, desktop viewport: choosing a Place row opens its popup and the pin is centred; a pin tap highlights the row; the sort switches order; a chip hides the rows
- [x] e2e, mobile viewport: the sheet toggles between peek and half; choosing a row drops it to peek and opens the popup
- [x] The spec gets user stories for the lists, the sort and the Rating. Its EEA "never store ratings" line points at the ADR
- [x] `scripts/check.sh` passes

## Comments

Built on branch `feat/trip-map`.

- **Sort** (`trip/src/places/placeOrder.ts`): `placeOrder(places, sort, minutes)` for A–Z, Rating (highest first) and Minutes (nearest first), with no value last and ties A–Z. `sortFor(saved, hasStay)` gives the default (Minutes with a selected Stay, else A–Z) and turns a saved Minutes into A–Z when no Stay is placed. `savedSort`/`saveSort` keep it in localStorage under `trip-map:place-sort:<tripId>`.
- **Rating** (`trip/src/places/places.ts`): the `Rating` type and `ratingText` ("4.6 · 3,246 reviews · Google via Wanderlog, Nov 2026"). The Place form (`PlacesPanel.tsx`) has Score, Reviews, Source and Taken (a month input); a blank score saves no Rating, and an edit then deletes the field. Rules: `validRating` in `firebase/trip.rules`, `rating` in both Place field lists.
- **Lists** (`TripView.tsx`, `PlaceList` in `PlacesPanel.tsx`, `openId` in `ComparisonPanel.tsx`): choosing a row sets `openPin` and a `focus` that `TripMap` pans to (zoom max(current, 16)); the Google InfoWindow skips its auto-pan while focused. The open card's row has `aria-current="true"`, and an effect scrolls it into view. The fake map moves its printed centre on focus, so e2e reads "center lat,lng zoom 16".
- **Layout** (`index.css`): a CSS grid. Desktop is a 22rem column (bar, then panel) beside the map. At 640px or less the panel is a bottom sheet with a "Lists" handle; `data-sheet="peek"` hides everything but the handle, the bar and the notice. Peek shows the whole bar (Add Place and Add Stay too, not only the chips), so Add Place is reachable without raising the sheet.
- **Seed and backfill**: `RATINGS` in `trip/scripts/seed-amsterdam.mjs`, written on each seeded Place. `trip/scripts/backfill-ratings.mjs` (`npm run backfill:ratings --prefix trip [-- --prod]`) updates only `rating` on the owner's Amsterdam Places matched by typed name and prints the catalogue names and Places it couldn't match. Its test runs under the seed emulator in its own project ID, so it doesn't disturb the seed test. Not yet run on prod.
