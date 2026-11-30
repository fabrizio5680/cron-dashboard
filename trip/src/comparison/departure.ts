// The one weekday and wall-clock time every Stay's transit minutes are computed for. weekday: 0 = Sunday … 6 = Saturday.
export type Departure = { weekday: number; time: string }; // time: 'HH:MM'

const DAY = 86400000;
const dayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

// The start date's weekday at 20:00, or Friday 20:00 with no start date: a typical evening out.
export function defaultDeparture(startDate: string | undefined): Departure {
  return { weekday: startDate ? dayOf(startDate) : 5, time: "20:00" };
}

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
// "Sat 20:00": what the Transit chip and the Place card's transit header show.
export const departureText = (d: Departure) => `${WEEKDAYS[d.weekday]} ${d.time}`;

// A Member's chosen departure is kept on this device only, per Trip; null clears it back to the default.
const storeKey = (tripId: string) => `trip-map:departure:${tripId}`;
export function savedDeparture(tripId: string): Departure | null {
  try {
    const d = JSON.parse(localStorage.getItem(storeKey(tripId)) ?? "null");
    const ok = Number.isInteger(d?.weekday) && d.weekday >= 0 && d.weekday <= 6 && /^([01]\d|2[0-3]):[0-5]\d$/.test(d.time);
    return ok ? { weekday: d.weekday, time: d.time } : null;
  } catch {
    return null; // a value this device can't read falls back to the default
  }
}
export function saveDeparture(tripId: string, d: Departure | null) {
  if (d) localStorage.setItem(storeKey(tripId), JSON.stringify(d));
  else localStorage.removeItem(storeKey(tripId));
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
