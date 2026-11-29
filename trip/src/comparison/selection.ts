import type { StayGroups } from "./ranking";

// 'YYYY-MM-DD' at instant `now` on the Trip's wall clock.
export const todayIn = (timeZone: string, now: Date) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);

type Dated = { checkIn?: string; checkOut?: string };

// The Stay selected on Trip open: the booked one whose dates cover today (check-out day excluded; with no check-out,
// the check-in day only), else the next upcoming booked one, else the first booked one; with nothing booked, the top-ranked.
// `groups.booked` is in check-in order, undated last, as groupStays returns it.
export function defaultStay<S extends Dated>(groups: StayGroups<S>, today: string): S | undefined {
  const booked = groups.booked.map((g) => g.stay);
  const covers = (s: S) => !!s.checkIn && s.checkIn <= today && (s.checkOut ? today < s.checkOut : today === s.checkIn);
  return booked.find(covers) ?? booked.find((s) => !!s.checkIn && s.checkIn > today) ?? booked[0] ?? groups.notBooked[0]?.stay;
}
