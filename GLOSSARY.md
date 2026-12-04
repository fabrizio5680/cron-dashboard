# Glossary

**Job**: a scheduled Hermes cron. Each has a slug and a display name.
_Avoid_: category (storage name only), cron type.

**Run**: one execution of a Job.

**Post**: the dashboard record of one Run: status, output, time, duration.

**Status**: outcome of a Run. `success`, `warning` (completed but no usable output), or `fail`.

**Registry**: the list of known Jobs with each one's latest Post summary. Drives the menu, dashboard and admin.

**Dashboard**: the landing page; one card per Job showing its latest Status.

**Stale**: a Job with no Post in 7+ days.

**Trip**: one destination over a date range (e.g. "Amsterdam, Dec 2026"). Each Trip has its own map.

**Place**: a pin worth visiting on a Trip. Has exactly one Interest.

Interests, Places and Stays each record which Member added them ("added by").
_Avoid_: venue, location, POI.

**Rating**: a review score a Place carries, with its review count, where it came from (e.g. Google via Wanderlog, Greenmeister) and when it was taken. A snapshot, not live; any Member edits or clears it. A Place may have none.
_Avoid_: stars, review (one review is not the score).

**Interest**: a Member-defined category of a Place within one Trip (e.g. Coffeeshop, Smoker-friendly bar). Exactly one per Place; shared by the Trip's Members; can be copied into a new Trip. Drives pin colour and filtering. Its colour is one of a fixed set of named colours (green, orange, sky, yellow, teal, lime, violet, coral); the name is what the Interest keeps, not how it is drawn. It may carry a Pictogram; without one its initials stand in. No two Interests on a Trip share both colour and Pictogram (or initials, when neither has a Pictogram).

**Pictogram**: one of a fixed set of drawn symbols (cup, glass, food, park, museum, music, shop, view, boat, must-see) a Member may give an Interest. The bed is reserved for Stays.
_Avoid_: icon, emoji, glyph (the initials are not a Pictogram).
_Avoid_: tag (a Place has one Interest, not many).

**Stay**: an accommodation on a Trip, compared against others by distance to Places. It starts as a candidate. A Member marks it **booked** once it's reserved, and a Trip can have several booked Stays (one per stretch of dates). Unbooked Stays stay on the Trip.
_Avoid_: hotel, accommodation, booking.

**Listing**: a Stay's page on Booking.com, Airbnb or another site. Only Stays have one.
_Avoid_: listing for a Place, or for any pin on the map.

**Member**: a signed-in person with access to a Trip. The creator is the first Member. Any Member adds others by email address, and the Trip appears for them at their next sign-in. Any Member except the creator can leave. All Members are equal, except that only the creator removes Members or deletes the Trip. Items a former Member added stay in the Trip.
_Avoid_: collaborator, guest, owner (owner means the dashboard's single owner).
