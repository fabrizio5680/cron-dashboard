# 17: Interests

Status: ready-for-agent
Blocked by: 16
Spec: `.scratch/trip-map/spec.md`

**What to build:** Members manage a Trip's Interests. A new Interest gets an automatic palette colour that avoids a same-colour, same-initials clash. Any Member renames it or changes its colour (with a "Looks the same as <Interest>" warning on a clash). Delete is blocked while Places use it. When creating a Trip, a Member can copy Interests from one of their earlier Trips, and the copies keep their colours. This ticket also creates the shared authorship pieces later tickets reuse: `addedBy`/`addedAt` at create, the Member-edit path (`editedBy`/`editedAt`), and the "Added by ana · edited by marco, 2 days ago" footer.

- [ ] A pure colour module exports `PALETTE` (8 hexes, in the spec's order), `glyphFor(name)` and `pickColour(existing, newName)`. It is written in erasable TS only and is importable by Node without a build
- [ ] Vitest covers the glyph cases (Coffeeshop → C, Cannabis café → CC, Smoker-friendly bar → SB, accents stripped, leading emoji or digit kept) and the pick cases (clash skip, unused first, then least-used, ties to the earlier colour)
- [ ] Names are unique per Trip, ignoring case (checked by the app)
- [ ] Deleting an Interest in use shows "N Places use this, so move them first" and is blocked
- [ ] Copying from an earlier Trip makes fresh docs with `addedBy` set to the copier, keeping colours
- [ ] Pure edit-footer module and its Vitest: added only; added + edited; relative time; email prefix
- [ ] Rules tests: only palette hexes are accepted (the test imports `PALETTE`, so drift fails); `addedBy == caller` at create and no edit fields; the Member-edit path needs `editedBy == caller` and `editedAt == request.time`; a spoofed `editedBy` is denied; unknown fields are denied
- [ ] e2e round-trips create, rename, colour change, delete and copy, and reads them back from the emulator
