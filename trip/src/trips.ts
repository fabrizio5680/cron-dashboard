import { addDoc, collection, deleteDoc, doc, getDocs, limit, query, serverTimestamp, updateDoc, writeBatch, type Firestore } from "firebase/firestore";
import { todayIn } from "./comparison/selection";
import { dateRange } from "./dates";
import type { LatLng } from "./google/adapter";

export type TripSettings = { name: string; startDate: string; endDate: string; timeZone: string };
export type Trip = TripSettings & { id: string; memberEmails: string[]; createdBy: string; mapCenter?: LatLng; mapZoom?: number };
export type Camera = { center: LatLng; zoom: number };
export type MapView = Camera | { bounds: { south: number; west: number; north: number; east: number } };

const EUROPE: Camera = { center: { lat: 50, lng: 10 }, zoom: 4 };

// Saved view, else fit the Places, else Europe.
export function initialView(trip: Partial<Pick<Trip, "mapCenter" | "mapZoom">>, points: LatLng[]): MapView {
  if (trip.mapCenter && trip.mapZoom != null) return { center: trip.mapCenter, zoom: trip.mapZoom };
  if (!points.length) return EUROPE;
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  return { bounds: { south: Math.min(...lats), north: Math.max(...lats), west: Math.min(...lngs), east: Math.max(...lngs) } };
}

// "1–4 May 2027 · 3 Members" under a Trip's name in the Trip list; the phone's band leaves out the year.
export const tripSubtitle = (t: Pick<Trip, "startDate" | "endDate" | "memberEmails">, year = true) =>
  [dateRange(t.startDate, t.endDate, year), t.memberEmails.length === 1 ? "just you" : `${t.memberEmails.length} Members`].filter(Boolean).join(" · ");

export const byStartDate = (a: { startDate?: string }, b: { startDate?: string }) =>
  (a.startDate ?? "￿").localeCompare(b.startDate ?? "￿");

// Current and upcoming Trips keep their lists on the device, so they open without signal.
export const preloads = (trip: Pick<Trip, "endDate" | "timeZone">, now: Date) => trip.endDate >= todayIn(trip.timeZone, now);

export async function createTrip(db: Firestore, email: string, settings: TripSettings) {
  const ref = await addDoc(collection(db, "trips"), { ...settings, memberEmails: [email], createdBy: email, createdAt: serverTimestamp() });
  return ref.id;
}

export const updateTrip = (db: Firestore, id: string, fields: Partial<TripSettings> | Camera) =>
  updateDoc(doc(db, "trips", id), "center" in fields ? { mapCenter: fields.center, mapZoom: fields.zoom } : fields);

// Children first (their rules read the Trip doc), in batches, then the Trip. A rerun picks up where a stop left off.
export async function deleteTrip(db: Firestore, id: string) {
  for (const kind of ["places", "stays", "interests"]) {
    for (;;) {
      const page = await getDocs(query(collection(db, "trips", id, kind), limit(400)));
      if (page.empty) break;
      const batch = writeBatch(db);
      page.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
  await deleteDoc(doc(db, "trips", id));
}
