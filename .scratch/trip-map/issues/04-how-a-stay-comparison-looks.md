# 04: How a Stay comparison looks

Type: prototype
Status: resolved
Blocked by: 06

## Question

How should the app show walking, cycling and public-transport minutes from 2–4 candidate Stays to a Trip's Places, so the owner can pick the best-placed Stay at a glance, on desktop and phone? (E.g. a Stay × Place matrix beside the map, a per-Stay summary like "8 Places within 15 min walk", selecting a Stay to label pins with minutes.) Prototype on a **real Google Map** (default basemap with POIs and the transit layer) with live Routes minutes, in a standalone throwaway app that takes no design from the cron dashboard.

History: a first round on a schematic SVG map styled like the cron dashboard was discarded on 2026-11-29. The owner wants the look of a real Google Map with full information, including public transport.

## Answer

**Winner: A (side panel ranking), with C's Place card.** The owner chose this on 2026-11-29.

- **Side panel**, Google Maps style. Mode chips (🚶 Walk, 🚲 Cycle, 🚆 Transit) and Interest filter chips sit at the top. Below them, the Stays are ranked by how many visible Places are within 15′ in the chosen mode; ties are broken by median minutes. Each Stay row shows its source, price, an "approx. location" flag, the median, and a ≤10′/≤20′/≤30′ bar. Selecting a Stay labels every Place pin with its minutes from that Stay.
- **Place card** (from C): tap a Place pin to open an info window. It shows the owner's name for the Place, its Interest, and a table of minutes from **every Stay in all three modes**, with the selected Stay highlighted. It ends with an "Open in Google Maps ↗" link built from `query_place_id`.
- **Map**: the real Google basemap with Google's own place icons, the transit layer on, and Advanced Markers coloured by Interest. Stays are 🛏 pins, and Airbnb Stays get a ±400 m circle.
- **Live data**: Places text search fetches only `id` and `location`. The Routes `computeRouteMatrix` runs once per mode (Stays × Places) and is kept in memory only. Shown names are owner-entered, per the EEA terms. The beta warning for walk and cycle is shown in the panel footer.
- **Rejected**: B, the Place × Stay matrix drawer. It's readable on desktop but squeezes the map and doesn't work on a phone.
- **Open, for the spec**: the phone layout (the panel turns into a bottom sheet) is unverified. Some Place matches from text search need checking.

Prototype (primary source): branch `prototype/trip-stay-comparison`, commit `ef11433`, at `.scratch/trip-map/prototype/`. Run it with `bash .scratch/trip-map/prototype/run.sh`. Local only: pushing is still refused with 403.
