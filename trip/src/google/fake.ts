import type { GoogleAdapter, LatLng, Mode, PlaceHit } from "./adapter";

// Deterministic stand-in for Google, used by e2e builds (VITE_FAKE_GOOGLE=1). It makes no network call.
export type FakeFixtures = {
  // formerIds: IDs Google has since replaced with `id`; asking for one answers with the new `id`.
  places: (Omit<PlaceHit, "name"> & { location: LatLng; formerIds?: string[] })[];
  // minutes[mode]["lat,lng>lat,lng"] = minutes from origin to destination; a missing pair has no route.
  minutes: Record<Mode, Record<string, number>>;
};

const key = (p: LatLng) => `${p.lat},${p.lng}`;

// calls: matrix calls made per mode; failing: modes whose next matrix calls reject; paused: modes whose matrix calls
// wait until resume() (e2e drives these through window.fakeGoogle).
export type FakeGoogle = GoogleAdapter & { calls: Record<Mode, number>; failing: Set<Mode>; paused: Set<Mode>; resume: () => void };

export function createFakeGoogle(fixtures: FakeFixtures): FakeGoogle {
  const calls = { WALK: 0, BICYCLE: 0, TRANSIT: 0 };
  const failing = new Set<Mode>();
  const paused = new Set<Mode>();
  const waiting: (() => void)[] = [];
  return {
    calls,
    failing,
    paused,
    resume() {
      paused.clear();
      waiting.splice(0).forEach((go) => go());
    },
    async searchPlaces(query) {
      const q = query.toLowerCase();
      return fixtures.places.filter((p) => p.label.toLowerCase().includes(q)).map(({ id, label }) => ({ id, label, name: label.split(",")[0] }));
    },
    async getPlaceLocation(placeId) {
      const hit = fixtures.places.find((p) => p.id === placeId || p.formerIds?.includes(placeId));
      return hit ? { id: hit.id, location: hit.location } : null;
    },
    async computeMatrix(mode, origins, destinations) {
      calls[mode]++;
      if (paused.has(mode)) await new Promise<void>((go) => waiting.push(go));
      if (failing.has(mode)) throw new Error(`Fake ${mode} matrix failed`);
      return origins.map((o) => destinations.map((d) => fixtures.minutes[mode][`${key(o)}>${key(d)}`] ?? null));
    },
  };
}
