import type { Authorship } from "../editFooter";
import type { LatLng } from "../google/adapter";
import { glyphFor } from "../interests/colour";

// Only Member-typed text and Google's place ID and position: EEA terms forbid storing Google's names, addresses or ratings.
export type Place = Authorship & {
  id: string;
  name: string;
  note?: string;
  interestId: string;
  googlePlaceId?: string;
  position?: LatLng;
  positionSource: "google" | "member";
  positionFetchedAt?: Date;
};

// query_place_id opens the matched Google place; query is the fallback Google uses when it can't find the ID.
export function mapsLink({ googlePlaceId, position }: { googlePlaceId?: string; position: LatLng }) {
  const q = new URLSearchParams({ api: "1", query: `${position.lat},${position.lng}` });
  if (googlePlaceId) q.set("query_place_id", googlePlaceId);
  return `https://www.google.com/maps/search/?${q}`;
}

const NO_INTEREST = { color: "#5f6368", glyph: "?", interest: "No Interest" };

export function pinLook(place: { interestId?: string }, interests: { id: string; name: string; color: string }[]) {
  const i = interests.find((x) => x.id === place.interestId);
  return i ? { color: i.color, glyph: glyphFor(i.name), interest: i.name } : NO_INTEREST;
}
