// The Place list's three orders. Places with no value sort last; ties fall back to A–Z.
export type PlaceSort = "name" | "rating" | "minutes";

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

// minutes: from the selected Stay; null (no route) and undefined (not computed yet) both count as no value.
export function placeOrder<P extends { name: string; rating?: { score: number } }>(
  places: P[],
  sort: PlaceSort,
  minutes: (p: P) => number | null | undefined,
): P[] {
  const key = (p: P) => (sort === "rating" ? (p.rating ? -p.rating.score : null) : sort === "minutes" ? (minutes(p) ?? null) : 0);
  return [...places].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    if (ka !== kb) return ka === null ? 1 : kb === null ? -1 : ka - kb;
    return byName(a, b);
  });
}

// The sort shown: the saved choice, else Minutes when there is a selected Stay and A–Z otherwise.
// Minutes is disabled with no placed Stay, so a saved Minutes then shows A–Z.
export function sortFor(saved: PlaceSort | null, hasStay: boolean): PlaceSort {
  if (saved === "minutes" && !hasStay) return "name";
  return saved ?? (hasStay ? "minutes" : "name");
}

// A Member's sort is kept on this device only, per Trip, like the transit departure.
const storeKey = (tripId: string) => `trip-map:place-sort:${tripId}`;
const SORTS: PlaceSort[] = ["name", "rating", "minutes"];
export function savedSort(tripId: string): PlaceSort | null {
  const raw = localStorage.getItem(storeKey(tripId));
  return SORTS.find((s) => s === raw) ?? null;
}
export const saveSort = (tripId: string, sort: PlaceSort) => localStorage.setItem(storeKey(tripId), sort);
