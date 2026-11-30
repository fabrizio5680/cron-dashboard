import { expect, test } from "vitest";
import { freshness } from "./freshness";

const NOW = new Date("2027-05-03T12:00:00Z");
const AT = { lat: 52.37, lng: 4.89 };
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86400_000);
const google = (positionFetchedAt?: Date) => ({ positionSource: "google" as const, position: AT, positionFetchedAt });

test.each([
  ["fetched just now", 0, "fresh"],
  ["fetched 25 days ago", 25, "fresh"],
  ["fetched a minute over 25 days ago", 25 + 1 / 1440, "due"],
  ["fetched 30 days ago", 30, "due"],
  ["fetched a minute over 30 days ago", 30 + 1 / 1440, "expired"],
  ["fetched a year ago", 365, "expired"],
])("a Google position %s is %s", (_, days, expected) => {
  expect(freshness(google(daysAgo(days)), NOW)).toBe(expected);
});

test("a Google position of unknown age is expired: it can't be shown as within 30 days", () => {
  expect(freshness(google(), NOW)).toBe("expired");
});

test("a Member's own position is skipped, however old", () => {
  expect(freshness({ positionSource: "member", position: AT }, NOW)).toBe("skip");
});

test("an unplaced item is skipped, Google-sourced or not", () => {
  expect(freshness({ positionSource: "google" }, NOW)).toBe("skip");
  expect(freshness({ positionSource: "member" }, NOW)).toBe("skip");
});
