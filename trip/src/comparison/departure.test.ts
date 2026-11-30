import { afterEach, expect, test, vi } from "vitest";
import { defaultDeparture, departureFallsBack, departureText, resolveDeparture, saveDeparture, savedDeparture } from "./departure";

const storage = (items: Record<string, string>) => vi.stubGlobal("localStorage", { getItem: (k: string) => items[k] ?? null });
afterEach(() => vi.unstubAllGlobals());

const AMS = "Europe/Amsterdam";
const at = (iso: string) => new Date(iso);

test("the default is the start date's weekday at 20:00, or Friday 20:00 with no start date", () => {
  expect(defaultDeparture("2027-05-01")).toEqual({ weekday: 6, time: "20:00" }); // a Saturday
  expect(defaultDeparture("2027-05-03")).toEqual({ weekday: 1, time: "20:00" }); // a Monday
  expect(defaultDeparture(undefined)).toEqual({ weekday: 5, time: "20:00" });
  expect(defaultDeparture("")).toEqual({ weekday: 5, time: "20:00" });
});

test.each([
  // [what, departure, startDate, now, expected UTC]
  ["the start date itself, in summer time", { weekday: 6, time: "20:00" }, "2027-05-01", "2027-03-01T12:00:00Z", "2027-05-01T18:00:00.000Z"],
  ["the start date itself, in winter time", { weekday: 5, time: "20:00" }, "2027-03-26", "2027-03-01T12:00:00Z", "2027-03-26T19:00:00.000Z"],
  ["the next matching day after the start date", { weekday: 1, time: "21:15" }, "2027-05-01", "2027-03-01T12:00:00Z", "2027-05-03T19:15:00.000Z"],
  ["the next matching day from today once the trip has begun", { weekday: 6, time: "20:00" }, "2027-05-01", "2027-05-03T10:00:00Z", "2027-05-08T18:00:00.000Z"],
  // Routes plans transit only up to 100 days ahead: past that, the next matching day from today.
  ["the next matching day from today when the start date is beyond Google's window", { weekday: 6, time: "20:00" }, "2027-05-01", "2026-11-29T12:00:00Z", "2026-12-05T19:00:00.000Z"],
  ["the start date when it is just inside the window", { weekday: 6, time: "20:00" }, "2027-03-06", "2026-11-29T12:00:00Z", "2027-03-06T19:00:00.000Z"],
  ["a later weekday that would pass the window falls back too", { weekday: 1, time: "20:00" }, "2027-03-06", "2026-11-29T12:00:00Z", "2026-11-30T19:00:00.000Z"],
  ["today when today matches, even past the time", { weekday: 5, time: "20:00" }, undefined, "2027-05-07T21:30:00Z", "2027-05-07T18:00:00.000Z"],
  // 23:30 UTC on Thursday is already Friday in Amsterdam.
  ["today in the Trip's time zone, not in UTC", { weekday: 5, time: "20:00" }, undefined, "2027-05-06T23:30:00Z", "2027-05-07T18:00:00.000Z"],
])("resolves to %s", (_, departure, startDate, now, expected) => {
  expect(resolveDeparture(departure, { startDate, timeZone: AMS, now: at(now) }).toISOString()).toBe(expected);
});

test("the time is wall-clock time in the Trip's own time zone", () => {
  const d = resolveDeparture({ weekday: 6, time: "20:00" }, { startDate: "2027-05-01", timeZone: "America/New_York", now: at("2027-03-01T12:00:00Z") });
  expect(d.toISOString()).toBe("2027-05-02T00:00:00.000Z");
});

test("a departure falls back only when it lands before a start date that is still ahead", () => {
  const trip = (startDate: string | undefined, now: string) => ({ startDate, timeZone: AMS, now: at(now) });
  const sat = { weekday: 6, time: "20:00" };
  const far = trip("2027-05-01", "2026-11-29T12:00:00Z");
  expect(departureFallsBack(resolveDeparture(sat, far), far)).toBe(true);
  const near = trip("2027-05-01", "2027-03-01T12:00:00Z");
  expect(departureFallsBack(resolveDeparture(sat, near), near)).toBe(false);
  const begun = trip("2027-05-01", "2027-05-03T10:00:00Z");
  expect(departureFallsBack(resolveDeparture(sat, begun), begun)).toBe(false);
  const none = trip(undefined, "2026-11-29T12:00:00Z");
  expect(departureFallsBack(resolveDeparture(sat, none), none)).toBe(false);
});

test("a departure reads as its short weekday and time", () => {
  expect(departureText({ weekday: 6, time: "20:00" })).toBe("Sat 20:00");
  expect(departureText({ weekday: 0, time: "07:45" })).toBe("Sun 07:45");
});

test("a saved departure is read back", () => {
  const items: Record<string, string> = {};
  vi.stubGlobal("localStorage", { getItem: (k: string) => items[k] ?? null, setItem: (k: string, v: string) => (items[k] = v) });
  saveDeparture("t1", { weekday: 2, time: "18:30" });
  expect(savedDeparture("t1")).toEqual({ weekday: 2, time: "18:30" });
});

test.each([
  ["not JSON", "{oops"],
  ["JSON of the wrong shape", '{"weekday":"Sat","time":"20:00"}'],
  ["a weekday out of range", '{"weekday":7,"time":"20:00"}'],
  ["a time that isn't HH:MM", '{"weekday":6,"time":"8pm"}'],
  ["null", "null"],
])("a saved departure that is %s reads as none", (_, raw) => {
  storage({ "trip-map:departure:t1": raw });
  expect(savedDeparture("t1")).toBeNull();
});
