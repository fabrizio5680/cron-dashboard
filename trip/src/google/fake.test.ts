import { expect, test } from "vitest";
import { createFakeGoogle } from "./fake";

const DAM = { lat: 52.373, lng: 4.893 };
const STAY = { lat: 52.36, lng: 4.88 };
const google = createFakeGoogle({
  places: [
    { id: "p-rookies", label: "Rookies, Korte Leidsedwarsstraat", location: { lat: 52.363, lng: 4.882 } },
    { id: "p-dam", label: "Dam Square", location: DAM, formerIds: ["p-dam-old"] },
  ],
  minutes: { WALK: { "52.36,4.88>52.373,4.893": 18 }, BICYCLE: {}, TRANSIT: {} },
});

test("search returns the fixed Places whose label contains the query, ignoring case", async () => {
  expect((await google.searchPlaces("rookies")).map((p) => p.id)).toEqual(["p-rookies"]);
  expect(await google.searchPlaces("nowhere")).toEqual([]);
});

test("place location comes from the fixtures, or null when Google has no such place", async () => {
  expect(await google.getPlaceLocation("p-dam")).toEqual({ id: "p-dam", location: DAM });
  expect(await google.getPlaceLocation("p-gone")).toBeNull();
});

test("a former place ID answers with Google's new ID", async () => {
  expect(await google.getPlaceLocation("p-dam-old")).toEqual({ id: "p-dam", location: DAM });
});

test("the matrix reads minutes per origin and destination from the table, null when there is no route", async () => {
  expect(await google.computeMatrix("WALK", [STAY], [DAM, STAY])).toEqual([[18, null]]);
  expect(await google.computeMatrix("BICYCLE", [STAY], [DAM])).toEqual([[null]]);
});
