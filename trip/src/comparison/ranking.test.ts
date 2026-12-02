import { expect, test } from "vitest";
import { groupStays, rankStays } from "./ranking";

const stays = [{ id: "far" }, { id: "canal" }, { id: "dam" }];
// minutes[stayId][placeId]; null is no route, a missing pair is not computed yet.
const minutes = {
  far: { a: 25, b: 31, c: 40, d: 18 },
  canal: { a: 5, b: 12, c: 25, d: 16 },
  dam: { a: 15, b: 6, c: 9, d: null },
};

test("Stays are ranked by Places within 15′, ties broken by the lower median", () => {
  const ranked = rankStays(stays, ["a", "b", "c"], minutes);
  // canal: 2 within 15′, median 12; dam: 3 within 15′ (15 counts), median 9; far: none.
  expect(ranked.map((r) => [r.stay.id, r.near, r.median])).toEqual([
    ["dam", 3, 9],
    ["canal", 2, 12],
    ["far", 0, 31],
  ]);
});

test("only the visible Places count, so hiding an Interest's Places can reorder the Stays", () => {
  expect(rankStays(stays, ["a", "d"], minutes).map((r) => r.stay.id)).toEqual(["canal", "dam", "far"]);
  expect(rankStays(stays, ["b", "c"], minutes).map((r) => r.stay.id)).toEqual(["dam", "canal", "far"]);
});

test("buckets count Places at ≤15′ and 15–30′; past 30′ and no route count in none", () => {
  const byId = Object.fromEntries(rankStays(stays, ["a", "b", "c", "d"], minutes).map((r) => [r.stay.id, r.buckets]));
  expect(byId).toEqual({ canal: [2, 2], dam: [3, 0], far: [0, 2] });
});

test("the median of an even count is the mean of the middle two; no route is left out of it", () => {
  const [canal] = rankStays([{ id: "canal" }], ["a", "b", "c", "d"], minutes);
  expect(canal.median).toBe(14);
  const [dam] = rankStays([{ id: "dam" }], ["a", "b", "c", "d"], minutes);
  expect(dam.median).toBe(9);
});

test("a Stay with no minutes yet ranks last with no median, and an equal tie keeps the given order", () => {
  const ranked = rankStays([{ id: "new" }, { id: "x" }, { id: "y" }], ["a"], { x: { a: 20 }, y: { a: 20 } });
  expect(ranked.map((r) => [r.stay.id, r.median])).toEqual([["x", 20], ["y", 20], ["new", null]]);
});

test("booked Stays come first by check-in, undated last; only the not-booked group is ranked", () => {
  const all = [
    { id: "far", booked: true, checkIn: "2027-05-03" },
    { id: "canal" },
    { id: "undated", booked: true },
    { id: "dam", booked: true, checkIn: "2027-05-01" },
    { id: "east" },
  ];
  const groups = groupStays(all, ["a", "b", "c"], { ...minutes, east: { a: 1, b: 2, c: 3 } });
  expect(groups.booked.map((r) => r.stay.id)).toEqual(["dam", "far", "undated"]);
  expect(groups.notBooked.map((r) => r.stay.id)).toEqual(["east", "canal"]);
  // Booked rows keep their score for the row text and the bar.
  expect(groups.booked[0].near).toBe(3);
});

test("with nothing booked there is one ranked group", () => {
  const groups = groupStays(stays, ["a", "b", "c"], minutes);
  expect(groups.booked).toEqual([]);
  expect(groups.notBooked.map((r) => r.stay.id)).toEqual(["dam", "canal", "far"]);
});

test("a score counts the visible Places with no time yet, so a partial result can say so", () => {
  const minutes = { a: { p1: 5, p2: null } };
  const [a] = rankStays([{ id: "a" }], ["p1", "p2", "p3"], minutes);
  // p2 has no route (a real answer); p3 was never computed.
  expect(a.missing).toBe(1);
  expect(rankStays([{ id: "b" }], ["p1"], minutes)[0].missing).toBe(1);
});
