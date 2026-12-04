// Interest colours, Pictograms and marks. Pure and erasable TS only: the seed script and the rules tests import this file
// straight from Node 24 (type stripping), so no enums, no imports, no build.
// An Interest stores a colour name and an optional Pictogram name, never how they are drawn
// (docs/adr/0003-interest-colours-stored-as-names.md). Both name lists are duplicated in firebase/trip.rules
// (rules can't import); the rules test catches drift.

// The one place a colour name becomes a hex value: Munich '72's bright fields, each carrying an ink mark at 5.8:1 or more
// (index.css draws marks in ink). No deep blue (Stay pins), no grey (No Interest). Change these and the mark colour
// together, or the marks stop reading.
export const COLOURS: Record<string, string> = {
  green: "#3dbb6b",
  orange: "#f7a21b",
  sky: "#5bb4e5",
  yellow: "#ffd23f",
  teal: "#2ec4c4",
  lime: "#a6d13a",
  violet: "#9b8fe0",
  coral: "#f2766b",
};
export const PALETTE = Object.keys(COLOURS);

// The bed is the Stays' own and never an Interest's.
export const PICTOGRAMS = ["cup", "glass", "food", "park", "museum", "music", "shop", "view", "boat", "must-see"];

// shortcut: an Interest not yet migrated still holds a hex value and draws as itself; drop once the migration has run.
export const hexFor = (color: string) => COLOURS[color] ?? color;

type Marked = { name: string; pictogram?: string };
type Coloured = Marked & { color: string };

const graphemes = new Intl.Segmenter();

// First character of each of the first 2 words. Letters are uppercased and unaccented; an emoji or digit stays as is.
export function glyphFor(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => {
      const first = graphemes.segment(word)[Symbol.iterator]().next().value?.segment ?? "";
      return /^\p{L}/u.test(first) ? first.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase() : first;
    })
    .join("");
}

// What a pin draws besides its colour: the Pictogram, or the initials when there is none.
export const markOf = ({ name, pictogram }: Marked) => pictogram || glyphFor(name);

// Another Interest that would draw the same pin: same colour and same mark.
export const clashWith = <T extends Coloured>(others: T[], name: string, color: string, pictogram?: string) =>
  others.find((o) => o.color === color && markOf(o) === markOf({ name, pictogram }));

// Skip colours whose Interest has the same mark; of the rest the least used, ties to the earlier palette colour.
export function pickColour(existing: Coloured[], newName: string, pictogram?: string): string {
  const mark = markOf({ name: newName, pictogram });
  const taken = new Set(existing.filter((e) => markOf(e) === mark).map((e) => e.color));
  const free = PALETTE.filter((c) => !taken.has(c));
  const uses = (c: string) => existing.filter((e) => e.color === c).length;
  // Only when 8 same-mark Interests hold every colour does nothing stay free; then fall back to the whole palette.
  return (free.length ? free : PALETTE).reduce((best, c) => (uses(c) < uses(best) ? c : best));
}
