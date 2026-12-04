import type { Authorship } from "../editFooter";
import type { LatLng } from "../google/adapter";
import { glyphFor, hexFor } from "../interests/colour";

// A review score snapshot: 0–5, review count, where it came from, and the month taken ('YYYY-MM').
export type Rating = { score: number; count: number; source: string; takenOn: string };

// Member-typed text, Google's place ID and position, and a Rating. EEA terms forbid storing Google's names, addresses
// or ratings; the owner stores Ratings anyway (docs/adr/0001-store-third-party-place-ratings.md).
export type Place = Authorship & {
  id: string;
  name: string;
  note?: string;
  interestId: string;
  rating?: Rating;
  googlePlaceId?: string;
  position?: LatLng;
  positionSource: "google" | "member";
  positionFetchedAt?: Date;
  // A locked pin can't be dragged or moved until a Member unlocks it. Stored as true, or absent when unlocked.
  locked?: boolean;
  // Not stored: an edit on this device the server hasn't confirmed (readChild).
  pending?: boolean;
};

// query_place_id opens the matched Google place; query is the fallback Google uses when it can't find the ID.
export function mapsLink({ googlePlaceId, position }: { googlePlaceId?: string; position: LatLng }) {
  const q = new URLSearchParams({ api: "1", query: `${position.lat},${position.lng}` });
  if (googlePlaceId) q.set("query_place_id", googlePlaceId);
  return `https://www.google.com/maps/search/?${q}`;
}

const NO_INTEREST = { color: "#5f6368", glyph: "?", interest: "No Interest" };

// color comes back as a hex value; pictogram, when the Interest has one, is drawn in place of the glyph.
export function pinLook(place: { interestId?: string }, interests: { id: string; name: string; color: string; pictogram?: string }[]) {
  const i = interests.find((x) => x.id === place.interestId);
  return i ? { color: hexFor(i.color), glyph: glyphFor(i.name), pictogram: i.pictogram, interest: i.name } : NO_INTEREST;
}

// "4.6 · 3,246 reviews · Google via Wanderlog, Nov 2026"
export function ratingText({ score, count, source, takenOn }: Rating) {
  const month = new Date(`${takenOn}-01T00:00:00Z`).toLocaleString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  return `${score.toFixed(1)} · ${count.toLocaleString("en-US")} ${count === 1 ? "review" : "reviews"} · ${source}, ${month}`;
}
