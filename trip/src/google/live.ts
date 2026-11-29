import type { GoogleAdapter } from "./adapter";

const PLACES = "https://places.googleapis.com/v1";

// Places (New) over REST: Autocomplete for search, Place Details (Essentials: id, location) for the position.
export function createLiveGoogle(mapsKey: string): GoogleAdapter {
  // One search session: Autocomplete calls are free when the session ends with a Place Details call.
  let session: string | null = null;

  async function call(url: string, fieldMask: string, body?: object) {
    const res = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": mapsKey, "X-Goog-FieldMask": fieldMask },
      body: body && JSON.stringify(body),
    });
    const json = await res.json();
    return { status: res.status, json, error: () => new Error(json.error?.message ?? `Google answered ${res.status}`) };
  }

  return {
    async searchPlaces(query, near) {
      session ??= crypto.randomUUID();
      const r = await call(`${PLACES}/places:autocomplete`, "suggestions.placePrediction.placeId,suggestions.placePrediction.text.text", {
        input: query,
        sessionToken: session,
        ...(near && { locationBias: { circle: { center: { latitude: near.lat, longitude: near.lng }, radius: 20000 } } }),
      });
      if (r.status !== 200) throw r.error();
      return (r.json.suggestions ?? []).flatMap((s: { placePrediction?: { placeId: string; text: { text: string } } }) =>
        s.placePrediction ? [{ id: s.placePrediction.placeId, label: s.placePrediction.text.text }] : [],
      );
    },
    async getPlaceLocation(placeId) {
      const token = session;
      session = null;
      const r = await call(`${PLACES}/places/${encodeURIComponent(placeId)}${token ? `?sessionToken=${token}` : ""}`, "id,location");
      if (r.status === 404) return null;
      if (r.status !== 200) throw r.error();
      return { id: r.json.id, location: { lat: r.json.location.latitude, lng: r.json.location.longitude } };
    },
    // shortcut: no live matrix yet; ticket 21 builds it on Routes computeRouteMatrix.
    computeMatrix: () => Promise.reject(new Error("live route matrix not built yet")),
  };
}
