import { expect, test } from "vitest";
import { defaultStay, todayIn } from "./selection";

const score = (stay: { id: string; checkIn?: string; checkOut?: string }) => ({ stay, near: 0, median: null, buckets: [0, 0] as [number, number], missing: 0 });
// The booked group as the ranking returns it: by check-in, undated last.
const first = score({ id: "first", checkIn: "2027-05-01", checkOut: "2027-05-03" });
const second = score({ id: "second", checkIn: "2027-05-03", checkOut: "2027-05-06" });
const undated = score({ id: "undated" });
const booked = [first, second, undated];
const notBooked = [score({ id: "top" }), score({ id: "next" })];
const pick = (today: string, b = booked) => defaultStay({ booked: b, notBooked }, today)?.id;

test("the booked Stay covering today, check-out day excluded", () => {
  expect(pick("2027-05-02")).toBe("first");
  expect(pick("2027-05-03")).toBe("second");
  expect(pick("2027-05-05")).toBe("second");
});

test("else the next upcoming booked Stay", () => {
  expect(pick("2027-04-20")).toBe("first");
  expect(pick("2027-05-02", [undated, second])).toBe("second");
});

test("else the first booked Stay", () => {
  expect(pick("2027-06-01")).toBe("first");
  expect(pick("2027-06-01", [undated])).toBe("undated");
});

test("with nothing booked, the top-ranked Stay; with no Stays, none", () => {
  expect(pick("2027-05-02", [])).toBe("top");
  expect(defaultStay({ booked: [], notBooked: [] }, "2027-05-02")).toBeUndefined();
});

test("today is the date in the Trip's time zone", () => {
  const now = new Date("2027-05-01T23:30:00Z");
  expect(todayIn("Europe/Amsterdam", now)).toBe("2027-05-02");
  expect(todayIn("America/New_York", now)).toBe("2027-05-01");
});
