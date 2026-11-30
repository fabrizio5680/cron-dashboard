import { expect, test } from "vitest";
import { clashWith, glyphFor, PALETTE, pickColour } from "./colour";

const [GREEN, PURPLE, BLUE, ORANGE] = ["#188038", "#8430ce", "#1967d2", "#c26401"];

test("the palette holds the 8 spec colours in order", () => {
  expect(PALETTE).toEqual(["#188038", "#8430ce", "#1967d2", "#c26401", "#007b83", "#b80672", "#795548", "#3949ab"]);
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

const i = (name: string, color: string) => ({ name, color });

test("the first Interest gets the first colour", () => {
  expect(pickColour([], "Coffeeshop")).toBe(GREEN);
});

test("an unused colour comes before a used one, in palette order", () => {
  expect(pickColour([i("Coffeeshop", GREEN), i("Museum", BLUE)], "Smoker-friendly bar")).toBe(PURPLE);
});

test("a colour held by an Interest with the same glyph is skipped", () => {
  expect(pickColour([i("Coffeeshop", GREEN)], "Cinema")).toBe(PURPLE);
  // All 8 used once; green ties for least used but its Interest is also C, so it is skipped.
  const all = PALETTE.map((c, n) => i(n === 0 ? "Coffeeshop" : `X${n}`, c));
  expect(pickColour(all, "Cinema")).toBe(PURPLE);
});

test("when all are used, the least-used wins, ties to the earlier colour", () => {
  const all = PALETTE.map((c, n) => i(`Thing ${n}`, c));
  expect(pickColour([...all, i("A", GREEN), i("B", PURPLE)], "Zoo")).toBe(BLUE);
  expect(pickColour([...all, i("A", GREEN), i("B", BLUE)], "Zoo")).toBe(PURPLE);
});

test("a clash is another Interest with the same colour and the same glyph", () => {
  const others = [i("Coffeeshop", GREEN), i("Cannabis café", ORANGE)];
  expect(clashWith(others, "Cinema", GREEN)?.name).toBe("Coffeeshop");
  expect(clashWith(others, "Museum", GREEN)).toBeUndefined();
  expect(clashWith(others, "Cinema", BLUE)).toBeUndefined();
});
