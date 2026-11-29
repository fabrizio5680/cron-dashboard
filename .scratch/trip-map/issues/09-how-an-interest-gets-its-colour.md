# 09: How an Interest gets its colour

Type: grilling
Status: resolved
Blocked by: none

## Question

How is an Interest's `color` (Data model and Firestore rules) chosen: assigned from a fixed palette in creation order, picked by the Member from a palette, or free hex; how does it stay readable as a `<Pin>` on the Google basemap (light and dark), and what happens when a Trip has more Interests than the palette has colours?

## Context

The seed script (How the seed Places get in) imports this ticket's colour rule from the app's code for the two seed Interests: Coffeeshop is created first, Smoker-friendly bar second. The rule must therefore live in a module that both the app and a Node script can import.

## Answer

Resolved 2026-11-29 with the owner (grilling).

1. **Who picks**: a new Interest gets its colour automatically. Any Member can change it to another palette colour. Free hex is rejected, because it can't guarantee readable pins.
2. **Palette, in order**: green `#188038`, purple `#8430ce`, blue `#1967d2`, orange `#c26401`, teal `#007b83`, magenta `#b80672`, brown `#795548`, indigo `#3949ab`. White on each passes at least 4.1:1 (orange is lowest, indigo highest at 7.7:1). There's no red (Stay pins) and no grey (No Interest). Pins have a white border, so one palette serves the light and dark basemap.
3. **Glyph**: every Interest pin shows white initials. Split the name on whitespace (hyphens stay inside a word), take the first letter of each of the first 2 words, uppercased and unaccented. Coffeeshop → C, Cannabis café → CC, Smoker-friendly bar → SB. A leading emoji or digit is used as is. The glyph is derived from `name` when shown and never stored. The minutes label for a selected Stay sits above the pin, not in the glyph.
4. **Auto-pick** (`pickColour`): skip colours already held by an Interest with the same glyph. Of the rest, take an unused colour, or else the least-used one, with ties going to the earlier palette colour. A Member can pick a clash on purpose; the picker warns "Looks the same as <Interest>". Rejected: blocking at 8 Interests or forcing unique colours, since rules can't check uniqueness across docs.
5. **Seed**: Coffeeshop (created first) gets green and Smoker-friendly bar gets purple.
6. **Code**: a pure module, `trip/src/interests/colour.ts`, in erasable TS only (no enums), exporting `PALETTE`, `glyphFor(name)` and `pickColour(existingInterests, newName)`. The app and `trip/scripts/seed-amsterdam.mjs` both import it; Node 24 runs `.ts` without a build step.
7. **Rules**: `firebase/trip.rules` accepts only the 8 hexes for `color`. The list is duplicated there because rules can't import. `firebase/test/trip.rules.test.js` imports `PALETTE` to test that every palette colour is accepted and one outside it is rejected, so drift fails the tests.
8. **No Interest**: a grey `#5f6368` pin with a "?" glyph.
9. **Copying into a new Trip**: copied Interests keep their colours. A clash with an Interest already in the target Trip is allowed; the warning shows only when someone edits.
