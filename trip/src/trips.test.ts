import { expect, test } from "vitest";
import { byStartDate, initialView, preloads } from "./trips";

test("the saved view wins over the Places", () => {
  expect(initialView({ mapCenter: { lat: 52.37, lng: 4.89 }, mapZoom: 14 }, [{ lat: 1, lng: 2 }])).toEqual({
    center: { lat: 52.37, lng: 4.89 },
    zoom: 14,
  });
});

test("with no saved view the map fits the Places", () => {
  expect(initialView({}, [{ lat: 52.3, lng: 4.9 }, { lat: 52.4, lng: 4.8 }])).toEqual({
    bounds: { south: 52.3, north: 52.4, west: 4.8, east: 4.9 },
  });
});

test("with no saved view and no Places the map shows Europe", () => {
  expect(initialView({}, [])).toEqual({ center: { lat: 50, lng: 10 }, zoom: 4 });
});

test("Trips sort by start date, undated last", () => {
  const trips = [{ startDate: "2027-05-01" }, {}, { startDate: "2026-12-30" }];
  expect(trips.sort(byStartDate)).toEqual([{ startDate: "2026-12-30" }, { startDate: "2027-05-01" }, {}]);
});

test.each([
  ["ends today", "2026-12-03", "Europe/Amsterdam", "2026-12-03T12:00:00Z", true],
  ["ends tomorrow", "2026-12-04", "Europe/Amsterdam", "2026-12-03T12:00:00Z", true],
  ["ended yesterday", "2026-12-02", "Europe/Amsterdam", "2026-12-03T12:00:00Z", false],
  ["already the next day in the Trip's time zone", "2026-12-03", "Europe/Amsterdam", "2026-12-03T23:30:00Z", false],
  ["still the end date in the Trip's time zone", "2026-12-03", "America/New_York", "2026-12-04T03:30:00Z", true],
])("a Trip that %s: preloads %s", (_, endDate, timeZone, now, expected) => {
  expect(preloads({ endDate, timeZone }, new Date(now))).toBe(expected);
});
