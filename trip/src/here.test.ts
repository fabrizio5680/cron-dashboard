import { expect, test } from "vitest";
import { metres, nextHere } from "./here";

test("metres between two points matches the known distance", () => {
  // Dam Square to Amsterdam Centraal is about 850 m as the crow flies.
  expect(Math.round(metres({ lat: 52.3731, lng: 4.8926 }, { lat: 52.3791, lng: 4.9003 }) / 10) * 10).toBe(850);
  expect(metres({ lat: 52.37, lng: 4.89 }, { lat: 52.37, lng: 4.89 })).toBe(0);
});

test("the kept position moves only after 150 m, so small drifts don't ask Google again", () => {
  const start = { lat: 52.37, lng: 4.89 };
  expect(nextHere(undefined, start)).toBe(start);
  const drift = { lat: 52.3709, lng: 4.89 }; // ~100 m north
  expect(nextHere(start, drift)).toBe(start);
  const walked = { lat: 52.3715, lng: 4.89 }; // ~167 m north
  expect(nextHere(start, walked)).toBe(walked);
});
