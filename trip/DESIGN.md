# Trip map: design system (Munich '72)

The trip app's own system. The repo root DESIGN.md is the cron dashboard's. Direction contract:
`.impeccable/surfaces/trip-src-tripview-tsx.md`. Tokens live in `src/index.css` `:root`; Interest colours live in
`src/interests/colour.ts`; Pictograms live in `src/interests/pictogram.tsx`.

## Thesis

Otl Aicher's 1972 Olympic system lends the type, palette, density and one signature move: **an Interest is a
Pictogram on a colour field**. The rest is white sheets, ink text and a grid. Google's basemap, POIs and transit
layer stay as Google draws them; only our chrome changes.

## Colour

| Role | Token / value | Use |
|---|---|---|
| Ink | `--ink` #10202e | All text, marks on bright fields, the chosen travel mode, the near-minutes pill |
| Band | `--band` #5bb4e5 | The Trip bar and the top of the phone sheet. Ink text on it (7.2:1) |
| Action / Stays | `--blue` #0b5fa5 | Primary buttons, links, Stay pins and bed tiles. White marks (6.6:1) |
| Selected Stay | `--selected` #ffd23f | The Stay the pins measure from, and nothing else |
| Tint | `--tonal` #dceef9, `--hover` #eef7fc | Pressed chips, hover |
| Error | `--danger` #c62828 | Destructive text and errors; outside the palette on purpose |
| Interests | green #3dbb6b, orange #f7a21b, sky #5bb4e5, yellow #ffd23f, teal #2ec4c4, lime #a6d13a, violet #9b8fe0, coral #f2766b | Interest fields; each carries an ink mark at 5.8:1 or more |
| No Interest | #c3cdd6 | Places without an Interest |

Interests store colour **names** (ADR 0003); hex values exist only in `COLOURS`. If you change a colour, check that
the ink mark still reads on it.

## Type

Archivo Variable (self-hosted through `@fontsource-variable/archivo`, so it is cached offline). Tabular figures
everywhere. Hierarchy is weight and size, never colour alone: Trip name is 22/700, a Stay's reach count is 30/700,
names are 15/600, and everything else is 14/400–600.

## Pictograms

Solid shapes on a 24px grid, drawn two ways from one source: a CSS mask (`.pictogram`) in the panel, and the same
mask inside the custom map tiles. Interest set: cup, glass, food, park, museum, music, shop, view, boat, must-see.
Reserved, never an Interest's: `bed`, `bed-check` (Stays), `walk`, `bike`, `tram` (travel modes). No emoji as icons.

## Shapes

- **Tile** (8px radius, white 2px edge): every map pin (`.tile-pin`), the glyph inside a minutes pill, Stay row bed
  tiles and Pictogram options. Pin, list and picker share one shape.
- Buttons and chips have an 8px radius, fields 6px, rows 10px and the phone sheet top 18px. No pills.
- No cards: the grid and hairlines (`--line`) separate content.

## States

- Chosen travel mode: ink fill, white text. Other pressed chips: tint fill with a band edge.
- An Interest filtered out is greyed and struck through.
- Selected Stay: yellow row. Open card: 2px ink ring.
- Within 15′ on the map: ink pill. It is not yellow, because yellow is also an Interest colour.
- Once a Stay is booked, the rest of the list is dimmed; their pins become hollow grey and shrink.
- Offline, not synced, quota error and update toast keep their existing behaviour and wording, with the new tokens.

## Known gaps

- The phone keeps a floating bar over the map, and the Interest chips stay in the sheet. The contract wants the
  header and mode control in the sheet's band, with the chips across the top of the map.
- The sheet has two heights (peek and half), not the contract's three.
- Place/Stay forms and the Trip list only inherit tokens; they have no dedicated pass.
