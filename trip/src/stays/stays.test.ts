import { expect, test } from "vitest";
import { parseStayLink, perNightCents, staySearchLinks } from "./stays";

test.each([
  [
    "a Booking.com link gives its dates and adults, and an exact position",
    "https://www.booking.com/hotel/nl/the-savoy.en-gb.html?checkin=2027-05-01&checkout=2027-05-04&group_adults=2&group_children=0&no_rooms=1",
    { source: "Booking.com", checkIn: "2027-05-01", checkOut: "2027-05-04", guests: 2, precision: "exact" },
  ],
  [
    "an Airbnb link on any country domain gives its dates and adults, and starts approximate",
    "https://www.airbnb.co.uk/rooms/12345678?check_in=2027-05-01&check_out=2027-05-03&adults=3&children=1",
    { source: "Airbnb", checkIn: "2027-05-01", checkOut: "2027-05-03", guests: 3, precision: "approximate" },
  ],
  [
    "a mobile Booking.com link without dates gives only the source",
    "https://m.booking.com/hotel/nl/the-savoy.html",
    { source: "Booking.com", precision: "exact" },
  ],
  [
    "an Airbnb share link carries nothing, but is still Airbnb and approximate",
    "https://www.airbnb.it/l/AbCdEf",
    { source: "Airbnb", precision: "approximate" },
  ],
  ["a short share link on another domain is labelled with that domain", "https://abnb.me/xyz", { source: "abnb.me", precision: "exact" }],
  [
    "any other link is labelled with its domain, without www, and its params are ignored",
    "https://www.hostelworld.com/hosteldetails.php?checkin=2027-05-01&group_adults=2",
    { source: "hostelworld.com", precision: "exact" },
  ],
  ["a look-alike domain is not Booking.com", "https://notbooking.com/x?checkin=2027-05-01", { source: "notbooking.com", precision: "exact" }],
  [
    "malformed dates and guest counts are dropped",
    "https://www.booking.com/hotel/nl/x.html?checkin=1%20May&checkout=2027-5-4&group_adults=two",
    { source: "Booking.com", precision: "exact" },
  ],
  [
    "impossible calendar dates are dropped",
    "https://www.booking.com/hotel/nl/x.html?checkin=2027-02-30&checkout=2027-13-01",
    { source: "Booking.com", precision: "exact" },
  ],
  [
    "a leap day is kept only in a leap year",
    "https://www.airbnb.com/rooms/1?check_in=2028-02-29&check_out=2027-02-29",
    { source: "Airbnb", checkIn: "2028-02-29", precision: "approximate" },
  ],
  ["no link means no source and an exact position", "", { source: null, precision: "exact" }],
  ["text that isn't a URL has no source", "the savoy", { source: null, precision: "exact" }],
])("%s", (_, link, expected) => {
  expect(parseStayLink(link)).toEqual(expected);
});

test("the per-night price divides the total by the nights, rounded to the cent, and needs both dates", () => {
  expect(perNightCents(45000, "2027-05-01", "2027-05-04")).toBe(15000);
  expect(perNightCents(10000, "2027-03-27", "2027-03-30")).toBe(3333); // across the clock change
  expect(perNightCents(45000, "2027-05-01", undefined)).toBeNull();
  expect(perNightCents(undefined, "2027-05-01", "2027-05-04")).toBeNull();
});

test("stay search links open each site's map around the point for the Trip's dates", () => {
  const { booking, airbnb } = staySearchLinks({ lat: 52.3634, lng: 4.8828 }, { startDate: "2027-05-01", endDate: "2027-05-04" });
  const b = new URL(booking);
  expect(b.origin + b.pathname).toBe("https://www.booking.com/searchresults.html");
  expect(Object.fromEntries(b.searchParams)).toMatchObject({ latitude: "52.3634", longitude: "4.8828", checkin: "2027-05-01", checkout: "2027-05-04" });
  const a = new URL(airbnb);
  expect(a.origin + a.pathname).toBe("https://www.airbnb.com/s/homes");
  const p = Object.fromEntries(a.searchParams);
  expect(p).toMatchObject({ checkin: "2027-05-01", checkout: "2027-05-04", search_by_map: "true" });
  // A box centred on the point, about 1 km each way.
  expect((Number(p.ne_lat) + Number(p.sw_lat)) / 2).toBeCloseTo(52.3634, 4);
  expect((Number(p.ne_lng) + Number(p.sw_lng)) / 2).toBeCloseTo(4.8828, 4);
  expect(Number(p.ne_lat) - Number(p.sw_lat)).toBeCloseTo(0.018, 3);
});
