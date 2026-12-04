# Interests store a colour name, not a hex value

The trip map's Interests stored their pin colour as a hex value from a palette that the Firestore rules also list, so the Munich '72 restyle of the Trip view (2026-12-04) would have left every saved Interest holding a colour the new rules reject. The owner decided that an Interest stores one of a fixed set of colour names (green, orange, sky, yellow, teal, lime, violet, coral) and, optionally, a Pictogram name; the app alone maps names to drawn colours and symbols, so a later restyle changes no stored data.

## Considered Options

- Keep hex values and swap the palette in the app and the rules: every restyle repeats a data migration.
- Keep the old hex values and map them to new colours when drawing: no migration, but stored values no longer say what is on screen and the rules keep a dead palette.

## Consequences

- One cutover: rules, app and a one-off migration go live together. Installed copies of the app that haven't taken the update can't add or edit an Interest until they do (minutes to hours, for 4 Members).
- The migration maps old hex values to the nearest named hue (`#188038` green, `#8430ce` violet, `#1967d2` sky, `#c26401` orange, `#007b83` teal, `#b80672` coral, `#795548` yellow, `#3949ab` lime), so Members keep the colours they know. It also gives the Amsterdam Coffeeshop the cup and Smoker-friendly bar the glass.
- The migration is a format change, not a Member edit: it leaves `editedBy` and `editedAt` alone, like the Google position refresh.
- Adding a colour or a Pictogram later means changing both the app and the rules.
