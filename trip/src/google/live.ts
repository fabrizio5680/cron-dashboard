import type { GoogleAdapter, LatLng } from "./adapter";

const PLACES = "https://places.googleapis.com/v1";

// Places (New) over REST: Autocomplete for search, Place Details (Essentials: id, location) for the position.
// Routes over REST for the travel-time matrix (Essentials: no routingPreference).
export function createLiveGoogle(mapsKey: string): GoogleAdapter {
  // One search session: Autocomplete calls are free when the session ends with a Place Details call.
  let session: string | null = null;

  async function call(url: string, fieldMask: string, body?: object) {
    const res = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": mapsKey, "X-Goog-FieldMask": fieldMask },
      body: body && JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({})); // an error page from a proxy is not JSON
    // 429 is our per-minute quota, which Google words as "Resource has been exhausted".
    const text = res.status === 429 ? "Google is busy. Wait a minute, then retry" : (json.error?.message ?? `Google answered ${res.status}`);
    return { status: res.status, json, error: () => new Error(text) };
  }

  return {
    async searchPlaces(query, near) {
      session ??= crypto.randomUUID();
      const r = await call(`${PLACES}/places:autocomplete`, "suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat.mainText.text", {
        input: query,
        sessionToken: session,
        ...(near && { locationBias: { circle: { center: { latitude: near.lat, longitude: near.lng }, radius: 20000 } } }),
      });
      if (r.status !== 200) throw r.error();
      type Prediction = { placeId: string; text: { text: string }; structuredFormat?: { mainText?: { text: string } } };
      return (r.json.suggestions ?? []).flatMap(({ placePrediction: p }: { placePrediction?: Prediction }) =>
        p ? [{ id: p.placeId, label: p.text.text, name: p.structuredFormat?.mainText?.text ?? p.text.text }] : [],
      );
    },
    async getPlaceLocation(placeId, opts) {
      const token = opts?.refresh ? null : session;
      if (!opts?.refresh) session = null;
      const r = await call(`${PLACES}/places/${encodeURIComponent(placeId)}${token ? `?sessionToken=${token}` : ""}`, "id,location");
      if (r.status === 404) return null;
      if (r.status !== 200) throw r.error();
      return { id: r.json.id, location: { lat: r.json.location.latitude, lng: r.json.location.longitude } };
    },
    // Routes computeRouteMatrix, split so no request passes Google's element limit (origins × destinations).
    // The requests run in parallel; a refused one rejects the whole matrix.
    async computeMatrix(mode, origins, destinations, departure) {
      const matrix: (number | null)[][] = origins.map(() => destinations.map(() => null));
      if (!origins.length || !destinations.length) return matrix;
      const limit = mode === "TRANSIT" ? 100 : 625;
      const rows = Math.min(origins.length, limit);
      const cols = Math.floor(limit / rows);
      const requests = [];
      for (let r = 0; r < origins.length; r += rows)
        for (let c = 0; c < destinations.length; c += cols) requests.push(block(r, c));
      await Promise.all(requests);
      return matrix;

      async function block(r0: number, c0: number) {
        const res = await call(ROUTES, "originIndex,destinationIndex,duration,condition", {
          origins: origins.slice(r0, r0 + rows).map(waypoint),
          destinations: destinations.slice(c0, c0 + cols).map(waypoint),
          travelMode: mode,
          ...(mode === "TRANSIT" && departure && { departureTime: departure.toISOString() }),
        });
        if (res.status !== 200 || !Array.isArray(res.json)) throw res.error();
        for (const e of res.json as { originIndex: number; destinationIndex: number; condition?: string; duration?: string }[])
          if (e.condition === "ROUTE_EXISTS" && e.duration)
            matrix[r0 + e.originIndex][c0 + e.destinationIndex] = Math.round(parseInt(e.duration) / 60); // duration is "749s"
      }
    },
  };
}

const ROUTES = "https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix";
const waypoint = (p: LatLng) => ({ waypoint: { location: { latLng: { latitude: p.lat, longitude: p.lng } } } });
