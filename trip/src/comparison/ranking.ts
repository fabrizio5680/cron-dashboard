// Travel minutes for one mode: minutes[stayId][placeId], null where Google has no route, missing while not computed.
// Held in memory only: Google's terms forbid storing travel times.
export type Minutes = Record<string, Record<string, number | null>>;

// near: Places within 15′. buckets: Places at ≤15′ and 15–30′ (the row's bar, split where the ranking counts). median: null without any route.
// missing: visible Places with no time yet (not computed, or the matrix failed), so the score may be low.
export type StayScore<S> = { stay: S; near: number; median: number | null; buckets: [number, number]; missing: number };

function median(values: number[]) {
  const a = [...values].sort((x, y) => x - y);
  const mid = a.length >> 1;
  return !a.length ? null : a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
}

// Ranks Stays by the visible Places (the Interest chips decide which) within 15′, ties broken by the lower median.
export function rankStays<S extends { id: string }>(stays: S[], visiblePlaceIds: string[], minutes: Minutes): StayScore<S>[] {
  const scores = stays.map((stay): StayScore<S> => {
    const times = visiblePlaceIds.map((p) => minutes[stay.id]?.[p]).filter((v): v is number => v != null);
    const within = (lo: number, hi: number) => times.filter((v) => v > lo && v <= hi).length;
    const missing = visiblePlaceIds.filter((p) => minutes[stay.id]?.[p] === undefined).length;
    return { stay, near: within(-1, 15), median: median(times), buckets: [within(-1, 15), within(15, 30)], missing };
  });
  return scores.sort((a, b) => b.near - a.near || (a.median ?? 1e9) - (b.median ?? 1e9));
}

export type StayGroups<S> = { booked: StayScore<S>[]; notBooked: StayScore<S>[] };

// Booked Stays first, by check-in with undated ones last; the 15′ ranking applies only to the rest.
// With nothing booked, notBooked holds every Stay, ranked.
export function groupStays<S extends { id: string; booked?: boolean; checkIn?: string }>(
  stays: S[],
  visiblePlaceIds: string[],
  minutes: Minutes,
): StayGroups<S> {
  const booked = rankStays(stays.filter((s) => s.booked), visiblePlaceIds, minutes);
  const key = (s: S) => s.checkIn ?? "9999-12-31";
  booked.sort((a, b) => (key(a.stay) < key(b.stay) ? -1 : key(a.stay) > key(b.stay) ? 1 : 0));
  return { booked, notBooked: rankStays(stays.filter((s) => !s.booked), visiblePlaceIds, minutes) };
}
