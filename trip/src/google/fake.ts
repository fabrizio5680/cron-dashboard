import type { GoogleAdapter, LatLng, Mode, PlaceHit } from "./adapter";

// Deterministic stand-in for Google, used by e2e builds (VITE_FAKE_GOOGLE=1). It makes no network call.
export type FakeFixtures = {
  // formerIds: IDs Google has since replaced with `id`; asking for one answers with the new `id`.
  places: (PlaceHit & { location: LatLng; formerIds?: string[] })[];
  // minutes[mode]["lat,lng>lat,lng"] = minutes from origin to destination; a missing pair has no route.
  minutes: Record<Mode, Record<string, number>>;
};

const key = (p: LatLng) => `${p.lat},${p.lng}`;

export function createFakeGoogle(fixtures: FakeFixtures): GoogleAdapter {
  return {
    async searchPlaces(query) {
      const q = query.toLowerCase();
      return fixtures.places.filter((p) => p.label.toLowerCase().includes(q)).map(({ id, label }) => ({ id, label }));
    },
    async getPlaceLocation(placeId) {
      const hit = fixtures.places.find((p) => p.id === placeId || p.formerIds?.includes(placeId));
      return hit ? { id: hit.id, location: hit.location } : null;
    },
    async computeMatrix(mode, origins, destinations) {
      return origins.map((o) => destinations.map((d) => fixtures.minutes[mode][`${key(o)}>${key(d)}`] ?? null));
    },
  };
}
