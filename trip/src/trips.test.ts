import { expect, test } from "vitest";
import { byStartDate, initialView } from "./trips";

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
