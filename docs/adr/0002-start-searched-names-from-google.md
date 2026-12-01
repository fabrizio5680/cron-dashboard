# Start searched Places and Stays with Google's name

The trip map's spec had Members type every name, because the EEA Maps terms forbid keeping Google's place names. On 2026-12-01 the owner decided that picking a search hit starts the Add Place and Add Stay forms with Google's name for it (the autocomplete's `structuredFormat.mainText`). Whatever the form holds is saved as the item's name, so a kept suggestion stores Google's name. The owner accepted that terms risk knowingly, as for Ratings in ADR 0001, judging it low because the app is for personal use by a few invited Members, not public.

## Considered Options

- Store only the place ID and look the name up live wherever it shows: within the terms, but `displayName` is a Place Details Pro field, and 25+ items per open would hit the 500-a-day GetPlace cap.
- Look the name up live only when a card opens, and keep typed names everywhere else: within the terms and cheap, but Members still type every name.

## Consequences

A saved name does not record where it came from, so a later move back within the terms cannot tell Google's names from typed ones; it would mean asking Members to retype names, or a live lookup. A map tap still starts with an empty name.
