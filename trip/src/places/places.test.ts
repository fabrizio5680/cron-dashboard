import { expect, test } from "vitest";
import { mapsLink, pinLook, ratingText } from "./places";

const AT = { lat: 52.363, lng: 4.882 };

test("Open in Google Maps uses the place ID when there is one, and the coordinates otherwise", () => {
  expect(mapsLink({ googlePlaceId: "ChIJ1", position: AT })).toBe(
    "https://www.google.com/maps/search/?api=1&query=52.363%2C4.882&query_place_id=ChIJ1",
  );
  expect(mapsLink({ position: AT })).toBe("https://www.google.com/maps/search/?api=1&query=52.363%2C4.882");
});

test("a pin takes its Interest's colour as a hex value, its glyph and Pictogram, or the grey ? when the Interest is missing", () => {
  const interests = [{ id: "i1", name: "Smoker-friendly bar", color: "violet" }, { id: "i2", name: "Coffeeshop", color: "green", pictogram: "cup" }];
  expect(pinLook({ interestId: "i1" }, interests)).toEqual({ color: "#9b8fe0", glyph: "SB", pictogram: undefined, interest: "Smoker-friendly bar" });
  expect(pinLook({ interestId: "i2" }, interests)).toEqual({ color: "#3dbb6b", glyph: "C", pictogram: "cup", interest: "Coffeeshop" });
  expect(pinLook({ interestId: "gone" }, interests)).toEqual({ color: "#c3cdd6", glyph: "?", interest: "No Interest" });
});

test("a Rating reads as score, review count, source and month taken", () => {
  expect(ratingText({ score: 4.6, count: 3246, source: "Google via Wanderlog", takenOn: "2026-11" })).toBe(
    "4.6 · 3,246 reviews · Google via Wanderlog, Nov 2026",
  );
  expect(ratingText({ score: 4, count: 1, source: "Greenmeister", takenOn: "2026-09" })).toBe("4.0 · 1 review · Greenmeister, Sep 2026");
});
