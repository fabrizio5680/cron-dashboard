import { createContext, useContext } from "react";

// Every Google call (Places search, Place Details, Routes matrix) goes through this one interface.
// The app takes it by injection (GoogleContext), so e2e builds swap in the deterministic fake.
// Places requests ask for Essentials fields only (id, location): EEA terms forbid showing Google's names with the map.

export type LatLng = { lat: number; lng: number };
export type Mode = "WALK" | "BICYCLE" | "TRANSIT";
// `label` is the search prediction text, shown only in the search results: it is never stored or shown on the map.
// A hit has no position: picking one calls getPlaceLocation, which also ends the billing session.
// label: Google's full prediction text (name and address); name: the place's own name alone.
export type PlaceHit = { id: string; label: string; name: string };

export interface GoogleAdapter {
  searchPlaces(query: string, near?: LatLng): Promise<PlaceHit[]>;
  // null when Google no longer knows the place (NOT_FOUND or closed). The returned id may differ from the one asked for.
  // refresh: a background position refresh, which must not end (or bill against) a Member's search session.
  getPlaceLocation(placeId: string, opts?: { refresh?: boolean }): Promise<{ id: string; location: LatLng } | null>;
  // Minutes from each origin (row) to each destination (column), null where there is no route. Never stored.
  computeMatrix(mode: Mode, origins: LatLng[], destinations: LatLng[], departure?: Date): Promise<(number | null)[][]>;
}

export const GoogleContext = createContext<GoogleAdapter | null>(null);

export function useGoogle(): GoogleAdapter {
  const google = useContext(GoogleContext);
  if (!google) throw new Error("GoogleContext is not provided");
  return google;
}
