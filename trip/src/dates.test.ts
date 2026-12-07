import { expect, test } from "vitest";
import { dateRange } from "./dates";

test.each([
  ["2027-05-01", "2027-05-04", "1–4 May 2027"],
  ["2027-04-30", "2027-05-02", "30 Apr – 2 May 2027"],
  ["2026-12-28", "2027-01-02", "28 Dec 2026 – 2 Jan 2027"],
  ["2027-05-01", undefined, "from 1 May 2027"],
  [undefined, "2027-05-04", "until 4 May 2027"],
  [undefined, undefined, ""],
])("dateRange(%s, %s) is %s", (start, end, text) => {
  expect(dateRange(start, end)).toBe(text);
});

test.each([
  ["2027-05-01", "2027-05-04", "1–4 May"],
  ["2026-12-28", "2027-01-02", "28 Dec – 2 Jan"],
])("dateRange(%s, %s) without the year is %s", (start, end, text) => {
  expect(dateRange(start, end, false)).toBe(text);
});
