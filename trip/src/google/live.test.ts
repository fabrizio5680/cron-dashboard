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

test("search asks Autocomplete (New) for place IDs and prediction text only, biased near the map", async () => {
  answer(200, { suggestions: [{ placePrediction: { placeId: "ChIJ1", text: { text: "Rookies, Amsterdam" } } }, { queryPrediction: {} }] });
  const google = createLiveGoogle("KEY");
  expect(await google.searchPlaces("rookies", { lat: 52.37, lng: 4.89 })).toEqual([{ id: "ChIJ1", label: "Rookies, Amsterdam" }]);
  expect(calls[0].url).toBe("https://places.googleapis.com/v1/places:autocomplete");
  expect(header(0, "X-Goog-Api-Key")).toBe("KEY");
  expect(header(0, "X-Goog-FieldMask")).toBe("suggestions.placePrediction.placeId,suggestions.placePrediction.text.text");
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

test("place location is null when Google no longer knows the place; other errors throw", async () => {
  answer(404, { error: { status: "NOT_FOUND" } });
  expect(await createLiveGoogle("KEY").getPlaceLocation("gone")).toBeNull();
  answer(429, { error: { status: "RESOURCE_EXHAUSTED", message: "quota" } });
  await expect(createLiveGoogle("KEY").getPlaceLocation("x")).rejects.toThrow("quota");
  await expect(createLiveGoogle("KEY").searchPlaces("x")).rejects.toThrow("quota");
});
