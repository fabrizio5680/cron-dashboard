import { expect, test } from "vitest";
import { clashWith, COLOURS, glyphFor, hexFor, markOf, PALETTE, pickColour, PICTOGRAMS } from "./colour";

const [GREEN, ORANGE, SKY, YELLOW] = ["green", "orange", "sky", "yellow"];

test("the palette holds the 8 colour names in order, each drawn as a hex value", () => {
  expect(PALETTE).toEqual(["green", "orange", "sky", "yellow", "teal", "lime", "violet", "coral"]);
  for (const c of PALETTE) expect(COLOURS[c]).toMatch(/^#[0-9a-f]{6}$/);
  expect(hexFor("violet")).toBe("#9b8fe0");
  // Not yet migrated: an old hex value draws as itself.
  expect(hexFor("#795548")).toBe("#795548");
});

test("the Pictograms are the 10 named ones, without the Stays' bed", () => {
  expect(PICTOGRAMS).toEqual(["cup", "glass", "food", "park", "museum", "music", "shop", "view", "boat", "must-see"]);
});

test("the mark is the Pictogram, or the initials when there is none", () => {
  expect(markOf({ name: "Coffeeshop", pictogram: "cup" })).toBe("cup");
  expect(markOf({ name: "Coffeeshop" })).toBe("C");
  expect(markOf({ name: "Coffeeshop", pictogram: "" })).toBe("C");
});

test.each([
  ["Coffeeshop", "C"],
  ["Cannabis café", "CC"],
  ["Smoker-friendly bar", "SB"],
  ["  brown   café  terrace ", "BC"],
  ["école", "E"],
  ["Ölçü ärger", "OA"],
  ["🍺 Bars", "🍺B"],
  ["❤️ love", "❤️L"],
  ["24h shop", "2S"],
])("glyph of %j is %j", (name, glyph) => {
  expect(glyphFor(name)).toBe(glyph);
});

const i = (name: string, color: string, pictogram?: string) => ({ name, color, pictogram });

test("the first Interest gets the first colour", () => {
  expect(pickColour([], "Coffeeshop")).toBe(GREEN);
});

test("an unused colour comes before a used one, in palette order", () => {
  expect(pickColour([i("Coffeeshop", GREEN), i("Museum", SKY)], "Smoker-friendly bar")).toBe(ORANGE);
});

test("a colour held by an Interest with the same glyph is skipped", () => {
  expect(pickColour([i("Coffeeshop", GREEN)], "Cinema")).toBe(ORANGE);
  // All 8 used once; green ties for least used but its Interest is also C, so it is skipped.
  const all = PALETTE.map((c, n) => i(n === 0 ? "Coffeeshop" : `X${n}`, c));
  expect(pickColour(all, "Cinema")).toBe(ORANGE);
});

test("a colour held by an Interest with the same Pictogram is skipped; the same initials with a Pictogram are not", () => {
  expect(pickColour([i("Coffeeshop", GREEN, "cup")], "Tea house", "cup")).toBe(ORANGE);
  // All 8 used once: green ties for least used and isn't skipped, because only the mark counts, not the initials.
  const all = PALETTE.map((c, n) => i(n === 0 ? "Coffeeshop" : `X${n}`, c, n === 0 ? "cup" : undefined));
  expect(pickColour(all, "Cinema")).toBe(GREEN);
  expect(pickColour(all, "Cinema", "music")).toBe(GREEN);
  expect(pickColour(all, "Tea house", "cup")).toBe(ORANGE);
});

test("when all are used, the least-used wins, ties to the earlier colour", () => {
  const all = PALETTE.map((c, n) => i(`Thing ${n}`, c));
  expect(pickColour([...all, i("A", GREEN), i("B", ORANGE)], "Zoo")).toBe(SKY);
  expect(pickColour([...all, i("A", GREEN), i("B", SKY)], "Zoo")).toBe(ORANGE);
});

test("a clash is another Interest with the same colour and the same glyph", () => {
  const others = [i("Coffeeshop", GREEN), i("Cannabis café", ORANGE)];
  expect(clashWith(others, "Cinema", GREEN)?.name).toBe("Coffeeshop");
  expect(clashWith(others, "Museum", GREEN)).toBeUndefined();
  expect(clashWith(others, "Cinema", SKY)).toBeUndefined();
});

test("a clash with Pictograms is the same colour and the same Pictogram, whatever the names", () => {
  const others = [i("Coffeeshop", GREEN, "cup"), i("Bar", YELLOW)];
  expect(clashWith(others, "Tea house", GREEN, "cup")?.name).toBe("Coffeeshop");
  expect(clashWith(others, "Cinema", GREEN)).toBeUndefined();
  expect(clashWith(others, "Tea house", GREEN, "glass")).toBeUndefined();
  expect(clashWith(others, "Brewery", YELLOW)?.name).toBe("Bar");
  expect(clashWith(others, "Brewery", YELLOW, "glass")).toBeUndefined();
});

// The marks on Interest fields are drawn in the ink token, so every field must keep it readable (WCAG AA, 4.5:1).
test("every Interest colour carries an ink mark at 4.5:1 or more", async () => {
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");
  const ink = css.match(/--ink:\s*(#[0-9a-f]{6})/i)![1];
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const [name, hex] of Object.entries(COLOURS))
    expect((luminance(hex) + 0.05) / (luminance(ink) + 0.05), name).toBeGreaterThanOrEqual(4.5);
});
