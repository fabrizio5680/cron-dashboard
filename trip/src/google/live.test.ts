import { afterEach, expect, test, vi } from "vitest";
import { createLiveGoogle } from "./live";

const calls: { url: string; init: RequestInit }[] = [];
const answer = (status: number, body: unknown) =>
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status });
  });
afterEach(() => {
  calls.length = 0;
  vi.unstubAllGlobals();
});
const header = (i: number, name: string) => new Headers(calls[i].init.headers).get(name);

test("search asks Autocomplete (New) for place IDs, prediction text and the place's name only, biased near the map", async () => {
  answer(200, {
    suggestions: [
      { placePrediction: { placeId: "ChIJ1", text: { text: "Rookies, Amsterdam" }, structuredFormat: { mainText: { text: "Rookies" } } } },
      { placePrediction: { placeId: "ChIJ2", text: { text: "Somewhere, Amsterdam" } } },
      { queryPrediction: {} },
    ],
  });
  const google = createLiveGoogle("KEY");
  expect(await google.searchPlaces("rookies", { lat: 52.37, lng: 4.89 })).toEqual([
    { id: "ChIJ1", label: "Rookies, Amsterdam", name: "Rookies" },
    // Without a structured name, the full text stands in.
    { id: "ChIJ2", label: "Somewhere, Amsterdam", name: "Somewhere, Amsterdam" },
  ]);
  expect(calls[0].url).toBe("https://places.googleapis.com/v1/places:autocomplete");
  expect(header(0, "X-Goog-Api-Key")).toBe("KEY");
  expect(header(0, "X-Goog-FieldMask")).toBe("suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat.mainText.text");
  const body = JSON.parse(calls[0].init.body as string);
  expect(body).toMatchObject({ input: "rookies", locationBias: { circle: { center: { latitude: 52.37, longitude: 4.89 } } } });
  expect(typeof body.sessionToken).toBe("string");
});

test("place location asks Place Details for the Essentials id and location, ending the search session", async () => {
  answer(200, { suggestions: [] });
  const google = createLiveGoogle("KEY");
  await google.searchPlaces("rookies");
  const token = JSON.parse(calls[0].init.body as string).sessionToken;
  answer(200, { id: "ChIJ2", location: { latitude: 52.363, longitude: 4.882 } });
  expect(await google.getPlaceLocation("ChIJ1")).toEqual({ id: "ChIJ2", location: { lat: 52.363, lng: 4.882 } });
  expect(calls[1].url).toBe(`https://places.googleapis.com/v1/places/ChIJ1?sessionToken=${token}`);
  expect(header(1, "X-Goog-FieldMask")).toBe("id,location");

  await google.getPlaceLocation("ChIJ1");
  expect(calls[2].url).toBe("https://places.googleapis.com/v1/places/ChIJ1");
});

test("a background refresh sends no session token and leaves a Member's search session open", async () => {
  answer(200, { suggestions: [] });
  const google = createLiveGoogle("KEY");
  await google.searchPlaces("rookies");
  const token = JSON.parse(calls[0].init.body as string).sessionToken;
  answer(200, { id: "ChIJ9", location: { latitude: 52.3, longitude: 4.8 } });
  await google.getPlaceLocation("ChIJ9", { refresh: true });
  expect(calls[1].url).toBe("https://places.googleapis.com/v1/places/ChIJ9");

  await google.getPlaceLocation("ChIJ1");
  expect(calls[2].url).toBe(`https://places.googleapis.com/v1/places/ChIJ1?sessionToken=${token}`);
});

test("an error answer that isn't JSON still names Google's status", async () => {
  vi.stubGlobal("fetch", async () => new Response("<html>Bad Gateway</html>", { status: 502 }));
  await expect(createLiveGoogle("KEY").getPlaceLocation("x")).rejects.toThrow("Google answered 502");
  await expect(createLiveGoogle("KEY").computeMatrix("WALK", [pt(0)], [pt(1)])).rejects.toThrow("Google answered 502");
});

test("Google's quota answer (429) reads as a wait, not as Google's wording", async () => {
  answer(429, { error: { message: "Resource has been exhausted (e.g. check quota)." } });
  await expect(createLiveGoogle("KEY").computeMatrix("WALK", [pt(0)], [pt(1)])).rejects.toThrow("Google is busy. Wait a minute, then retry");
});

test("place location is null when Google no longer knows the place; other errors throw", async () => {
  answer(404, { error: { status: "NOT_FOUND" } });
  expect(await createLiveGoogle("KEY").getPlaceLocation("gone")).toBeNull();
  answer(500, { error: { status: "INTERNAL", message: "internal" } });
  await expect(createLiveGoogle("KEY").getPlaceLocation("x")).rejects.toThrow("internal");
  await expect(createLiveGoogle("KEY").searchPlaces("x")).rejects.toThrow("internal");
});

const ROUTES = "https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix";
type Waypoint = { waypoint: { location: { latLng: { latitude: number; longitude: number } } } };
const pt = (i: number) => ({ lat: 52 + i / 1000, lng: 4.9 });
const latLng = (p: { lat: number; lng: number }): Waypoint => ({ waypoint: { location: { latLng: { latitude: p.lat, longitude: p.lng } } } });
const indexOf = (w: Waypoint) => Math.round((w.waypoint.location.latLng.latitude - 52) * 1000);
// Answers every matrix request like Google, elements in reverse order: pt(r) to pt(c) takes 100 * r + c minutes.
const routes = () =>
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const body: { origins: Waypoint[]; destinations: Waypoint[] } = JSON.parse(init.body as string);
    const elements = body.origins.flatMap((o, oi) =>
      body.destinations.map((d, di) => ({
        originIndex: oi, destinationIndex: di, condition: "ROUTE_EXISTS", duration: `${(100 * indexOf(o) + indexOf(d)) * 60}s`,
      })),
    );
    return new Response(JSON.stringify(elements.reverse()), { status: 200 });
  });

test("the matrix asks Routes for one mode with lat/lng waypoints, and turns durations into whole minutes", async () => {
  answer(200, [
    { originIndex: 0, destinationIndex: 1, condition: "ROUTE_EXISTS", duration: "749s" },
    { originIndex: 0, destinationIndex: 0, condition: "ROUTE_NOT_FOUND" },
    { originIndex: 1, destinationIndex: 0, status: { code: 5 } },
    { originIndex: 1, destinationIndex: 1, condition: "ROUTE_EXISTS", duration: "60s" },
  ]);
  const google = createLiveGoogle("KEY");
  expect(await google.computeMatrix("WALK", [pt(0), pt(1)], [pt(2), pt(3)])).toEqual([[null, 12], [null, 1]]);
  expect(calls[0].url).toBe(ROUTES);
  expect(header(0, "X-Goog-Api-Key")).toBe("KEY");
  expect(header(0, "X-Goog-FieldMask")).toBe("originIndex,destinationIndex,duration,condition");
  expect(JSON.parse(calls[0].init.body as string)).toEqual({
    origins: [latLng(pt(0)), latLng(pt(1))], destinations: [latLng(pt(2)), latLng(pt(3))], travelMode: "WALK",
  });
});

test("transit sends the departure time; walk and cycle never do", async () => {
  answer(200, []);
  const google = createLiveGoogle("KEY");
  const departure = new Date("2027-05-01T18:00:00Z");
  await google.computeMatrix("TRANSIT", [pt(0)], [pt(1)], departure);
  await google.computeMatrix("BICYCLE", [pt(0)], [pt(1)], departure);
  expect(JSON.parse(calls[0].init.body as string)).toMatchObject({ travelMode: "TRANSIT", departureTime: "2027-05-01T18:00:00.000Z" });
  expect(JSON.parse(calls[1].init.body as string)).not.toHaveProperty("departureTime");
});

test.each([
  ["TRANSIT", 4, 30, 100, 2],
  ["WALK", 4, 300, 625, 2],
  ["WALK", 30, 30, 625, 2],
  ["TRANSIT", 120, 1, 100, 2],
  ["TRANSIT", 4, 25, 100, 1],
] as const)("a %s matrix of %i × %i goes in requests of at most %i elements (%i requests)", async (mode, rows, cols, limit, requests) => {
  routes();
  const origins = Array.from({ length: rows }, (_, i) => pt(i));
  const destinations = Array.from({ length: cols }, (_, i) => pt(i));
  const matrix = await createLiveGoogle("KEY").computeMatrix(mode, origins, destinations);
  expect(calls).toHaveLength(requests);
  for (const c of calls) {
    const body = JSON.parse(c.init.body as string);
    expect(body.origins.length * body.destinations.length).toBeLessThanOrEqual(limit);
  }
  expect(matrix).toEqual(origins.map((_, r) => destinations.map((_, c) => 100 * r + c)));
});

test("an empty matrix makes no request, and a refused one throws Google's message", async () => {
  answer(403, { error: { message: "Routes API has not been used" } });
  const google = createLiveGoogle("KEY");
  expect(await google.computeMatrix("WALK", [pt(0)], [])).toEqual([[]]);
  expect(await google.computeMatrix("WALK", [], [pt(0)])).toEqual([]);
  expect(calls).toHaveLength(0);
  await expect(google.computeMatrix("WALK", [pt(0)], [pt(1)])).rejects.toThrow("Routes API has not been used");
});
