# 19: Amsterdam seed script

Status: ready-for-agent
Blocked by: 18
Spec: `.scratch/trip-map/spec.md`

**What to build:** the owner runs one Node script to create the Amsterdam Trip with Coffeeshop (green), Smoker-friendly bar (purple) and the 15 Places listed in the spec. Only Café Hill Street Blues gets a note ("Reconfirm smoking"). The script also merges the owner's email into the allowlist. Matches come from Places Text Search (New), restricted to Amsterdam, using a Places-only server key. Each row needs a y/n before writing.

- [ ] Uses the Admin SDK (`firebase-admin` as a trip devDependency) through application-default credentials, never the Hermes service account
- [ ] Requires `--start` and `--end` (`YYYY-MM-DD`); the Trip has `name: 'Amsterdam'`, `timeZone: 'Europe/Amsterdam'`, the owner as creator and only Member, and no saved view
- [ ] Interest colours come from the colour module's `pickColour` (imported), with no hardcoded hex
- [ ] A review table shows typed name, Google name, address and distance from the centre. Confirmed rows store Google position fields and the typed name; dropped rows are skipped
- [ ] Targets the emulator by default; `--prod` prints project and database and asks to confirm
- [ ] Stops if the owner already has a Trip named Amsterdam; merges into the allowlist without removing anyone
- [ ] An emulator test checks the Trip, both Interests with their colours, the confirmed Places and the allowlist merge, and that a second run stops
