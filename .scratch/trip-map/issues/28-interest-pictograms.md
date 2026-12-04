# 28: Interest colour names and Pictograms

Status: ready-for-agent
Blocked by: none
Spec: `.scratch/trip-map/spec.md` (this ticket changes it; decided with the owner on 2026-12-04)
Decisions: `GLOSSARY.md` (Interest, Pictogram), `docs/adr/0003-interest-colours-stored-as-names.md`
Design: `.impeccable/surfaces/trip-src-tripview-tsx.md` (direction contract), prototype https://claude.ai/artifact/WoQYTnvRCz7dxrjaxcLKji (Interest pictograms board)

**What to build:** an Interest stores a colour name instead of a hex value and may carry a Pictogram. Pins, chips and list rows draw the Pictogram, or the initials when there is none. This is the data layer for the Munich '72 restyle of the Trip view. The restyle itself is a separate piece of work; this ticket only needs the Pictogram to show where the initials show today.

**Data**
- `color`: one of `green`, `orange`, `sky`, `yellow`, `teal`, `lime`, `violet`, `coral`. It is no longer a hex value.
- `pictogram` (optional): one of `cup`, `glass`, `food`, `park`, `museum`, `music`, `shop`, `view`, `boat`, `must-see`.
- The bed is the Stay pictogram and is never an Interest's. No Interest colour is the Stays' deep blue.
- The app alone maps names to hex values and SVG symbols. Hex values and SVG paths come from the prototype board. Watch out: the prototype uses `#ffd23f` both for the yellow Interest and for the minutes highlight; the restyle must separate them, so keep the hex map in one place.

**Rules** (`firebase/trip.rules`)
- `validInterest` accepts only the 8 names for `color`, and allows an optional `pictogram` that must be one of the 10 names.
- Add `pictogram` to the Interest create and update field lists.
- The duplicated list keeps its "rules can't import" comment, now pointing at the names list in `colour.ts`.

**Mark and clash** (`trip/src/interests/colour.ts`)
- An Interest's mark is its Pictogram, or `glyphFor(name)` when it has none.
- `clashWith` means the same colour and the same mark.
- `pickColour` skips colours held by an Interest with the same mark; otherwise it keeps its current tie-breaking.
- `pinLook` (`trip/src/places/places.ts`) returns the colour name's hex value plus the Pictogram or the initials.

**Interest sheet** (`InterestsPanel.tsx`)
- A Pictogram picker: the 10 Pictograms plus "None (initials)". It starts on None and never suggests one from the name.
- The suggested colour follows the mark: changing the Pictogram re-runs `pickColour` until the Member picks a colour themselves.
- The clash message names both: "Same colour and pictogram as Coffeeshop".

**Copy:** `copyInterests` (`trip/src/children.ts`) copies `pictogram` with `name` and `color`.

**Seed:** `trip/scripts/seed-amsterdam.mjs` writes colour names, and gives Coffeeshop `cup` and Smoker-friendly bar `glass`.

**Migration:** a one-off script, `trip/scripts/migrate-interest-colours.mjs`, run on every Trip's Interests.
- It maps old hex values to names by nearest hue: `#188038` green, `#8430ce` violet, `#1967d2` sky, `#c26401` orange, `#007b83` teal, `#b80672` coral, `#795548` yellow, `#3949ab` lime.
- On the owner's Trip named Amsterdam it sets `pictogram` by typed name: Coffeeshop → `cup`, Smoker-friendly bar → `glass`.
- It leaves `editedBy` and `editedAt` alone, since this is a format change and not a Member edit.
- It skips an Interest whose `color` is already a name, so it is safe to run again.
- It reports any `color` it doesn't recognise and leaves that Interest unchanged.
- Like `backfill-ratings.mjs`, it defaults to the emulator. With `--prod` it uses ADC on the `trip-map` database, refuses if `GOOGLE_APPLICATION_CREDENTIALS` is set, prints a dry-run of every change, and asks y/n before writing.

**Rollout** (one cutover, per the ADR; follow `docs/agents/runbook.md`)
1. Deploy the rules.
2. Deploy the app.
3. Run the migration on prod.

Installed copies that haven't taken the update can't add or edit an Interest until they do.

**Checks**
- [ ] `colour.test.ts`: the names list; the mark; `clashWith` with a Pictogram, without one, and mixed; `pickColour` skipping colours that share a mark
- [ ] `places.test.ts`: `pinLook` returns the hex value for the name, plus the Pictogram or the initials
- [ ] Rules tests (`firebase/test/trip.rules.test.js`): each name accepted; a hex value and an unknown name denied; a valid Pictogram accepted; an unknown one or `bed` denied; no Pictogram allowed
- [ ] A migration test under the emulator: hex to name for all 8 values; the Amsterdam Pictograms set; `editedBy` and `editedAt` untouched; a second run changes nothing; an unknown value reported and left alone
- [ ] Seed test updated
- [ ] e2e fixtures seed colour names in place of hex values (every `trip/e2e/*.spec.ts` that seeds an Interest)
- [ ] e2e: picking a Pictogram in the Interest sheet shows it on that Interest's pins and chip; a clash is refused with the message above; copying Interests to a new Trip keeps the Pictogram
- [ ] The spec says an Interest has a named colour and an optional Pictogram, and its "looks like a real Google Map" line is replaced by the Munich '72 direction
- [ ] `scripts/check.sh` passes

## Comments
