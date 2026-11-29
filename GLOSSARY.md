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
_Avoid_: venue, location, POI.

**Interest**: the owner-defined category of a Place (e.g. Coffeeshop, Smoker-friendly bar). Exactly one per Place; shared across all Trips. Drives pin colour and filtering.
_Avoid_: tag (a Place has one Interest, not many).

**Stay**: a candidate accommodation on a Trip, compared against others by distance to Places. A candidate, not a booking.
_Avoid_: hotel, accommodation, booking.
