// The one weekday and wall-clock time every Stay's transit minutes are computed for. weekday: 0 = Sunday … 6 = Saturday.
export type Departure = { weekday: number; time: string }; // time: 'HH:MM'

const DAY = 86400000;
const dayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

// The start date's weekday at 20:00, or Friday 20:00 with no start date: a typical evening out.
export function defaultDeparture(startDate: string | undefined): Departure {
  return { weekday: startDate ? dayOf(startDate) : 5, time: "20:00" };
}

// How far `timeZone`'s wall clock is ahead of UTC at instant `t`, in ms.
function offset(t: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
  }).formatToParts(t);
  const p = Object.fromEntries(parts.map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t;
}

// The next date with the departure's weekday on or after the later of today and the start date, at its time in the Trip's time zone.
export function resolveDeparture(departure: Departure, trip: { startDate?: string; timeZone: string; now: Date }): Date {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: trip.timeZone }).format(trip.now); // 'YYYY-MM-DD'
  const from = trip.startDate && trip.startDate > today ? trip.startDate : today;
  const date = addDays(from, (departure.weekday - dayOf(from) + 7) % 7);
  const wall = Date.parse(`${date}T${departure.time}:00Z`);
  // Correct by the offset at the first guess, then again in case that crossed a daylight-saving change.
  return new Date(wall - offset(wall - offset(wall, trip.timeZone), trip.timeZone));
}
