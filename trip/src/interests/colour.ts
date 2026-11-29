// Interest colours and glyphs. Pure and erasable TS only: the seed script and the rules tests import this file
// straight from Node 24 (type stripping), so no enums, no imports, no build.
// The palette is duplicated in firebase/trip.rules (rules can't import); the rules test catches drift.

// Green, purple, blue, orange, teal, magenta, brown, indigo. No red (Stay pins), no grey (No Interest).
export const PALETTE = ["#188038", "#8430ce", "#1967d2", "#c26401", "#007b83", "#b80672", "#795548", "#3949ab"];

type Coloured = { name: string; color: string };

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

// Another Interest that would draw the same pin: same colour and same glyph.
export const clashWith = <T extends Coloured>(others: T[], name: string, color: string) =>
  others.find((o) => o.color === color && glyphFor(o.name) === glyphFor(name));

// Skip colours whose Interest has the same glyph; of the rest the least used, ties to the earlier palette colour.
export function pickColour(existing: Coloured[], newName: string): string {
  const glyph = glyphFor(newName);
  const taken = new Set(existing.filter((e) => glyphFor(e.name) === glyph).map((e) => e.color));
  const free = PALETTE.filter((c) => !taken.has(c));
  const uses = (c: string) => existing.filter((e) => e.color === c).length;
  // Only when 8 same-glyph Interests hold every colour does nothing stay free; then fall back to the whole palette.
  return (free.length ? free : PALETTE).reduce((best, c) => (uses(c) < uses(best) ? c : best));
}
