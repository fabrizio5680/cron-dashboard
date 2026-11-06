# Glossary

**Job**: a scheduled Hermes cron. Each has a slug and a display name.
_Avoid_: category (storage name only), cron type.

**Run**: one execution of a Job.

**Post**: the dashboard record of one Run: status, output, time, duration.

**Status**: outcome of a Run. `success`, `warning` (completed but no usable output), or `fail`.

**Registry**: the list of known Jobs with each one's latest Post summary. Drives the menu, dashboard and admin.

**Dashboard**: the landing page; one card per Job showing its latest Status.

**Stale**: a Job with no Post in 7+ days.
