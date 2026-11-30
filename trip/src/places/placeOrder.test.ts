import { afterEach, expect, test, vi } from "vitest";
import { placeOrder, savedSort, sortFor } from "./placeOrder";

afterEach(() => vi.unstubAllGlobals());

const r = (score: number) => ({ score, count: 10, source: "Google via Wanderlog", takenOn: "2026-11" });
// Minutes from the selected Stay: undefined while not computed, null for no route.
const MINUTES: Record<string, number | null | undefined> = { Abraxas: 12, "Bar Alto": 5, Café: null, Dam: 12, Echo: undefined };
const PLACES = [
  { id: "e", name: "Echo", rating: r(4.6) },
  { id: "d", name: "Dam", rating: r(4.4) },
  { id: "c", name: "Café" },
  { id: "b", name: "Bar Alto", rating: r(4.6) },
  { id: "a", name: "Abraxas", rating: r(4.1) },
];
const names = (sort: "name" | "rating" | "minutes") => placeOrder(PLACES, sort, (p) => MINUTES[p.name]).map((p) => p.name);

test("A–Z sorts by name", () => {
  expect(names("name")).toEqual(["Abraxas", "Bar Alto", "Café", "Dam", "Echo"]);
});

test("Rating puts the highest score first, ties A–Z, and Places with no Rating last", () => {
  expect(names("rating")).toEqual(["Bar Alto", "Echo", "Dam", "Abraxas", "Café"]);
});

test("Minutes puts the nearest first, ties A–Z, and no route or not yet computed last", () => {
  expect(names("minutes")).toEqual(["Bar Alto", "Abraxas", "Dam", "Café", "Echo"]);
});

test("the default is Minutes with a selected Stay and A–Z without; a saved choice wins unless it is Minutes with no Stay", () => {
  expect(sortFor(null, true)).toBe("minutes");
  expect(sortFor(null, false)).toBe("name");
  expect(sortFor("rating", true)).toBe("rating");
  expect(sortFor("name", true)).toBe("name");
  expect(sortFor("minutes", false)).toBe("name");
});

test.each([
  ["rating", "rating"],
  ["minutes", "minutes"],
  ["an unknown value", null],
  ["a JSON string", null],
])("a saved sort of %s reads as %s", (what, expected) => {
  const raw = { rating: "rating", minutes: "minutes", "an unknown value": "stars", "a JSON string": '"name"' }[what];
  vi.stubGlobal("localStorage", { getItem: () => raw });
  expect(savedSort("t1")).toBe(expected);
});
