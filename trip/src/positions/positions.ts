import { deleteField, doc, serverTimestamp, updateDoc, type Firestore } from "firebase/firestore";
import { editChild } from "../children";
import type { GoogleAdapter, LatLng } from "../google/adapter";
import type { Positioned } from "./freshness";

// Places and Stays store the same position fields, so every write here works on both.
export type PositionKind = "places" | "stays";
// The item a map pin stands for. pinId and pinRef are the only encode and decode of a pin's string id ("<kind>/<id>").
export type PinRef = { kind: PositionKind; id: string };
export const pinId = ({ kind, id }: PinRef) => `${kind}/${id}`;
export const pinRef = (pin: string): PinRef => {
  const at = pin.indexOf("/");
  return { kind: pin.slice(0, at) as PositionKind, id: pin.slice(at + 1) };
};
type Item = Positioned & { id: string; googlePlaceId?: string };

// Where a new Place goes: a picked search hit (Google's ID and position) or a map tap (the Member's own position).
// name: Google's name for a picked search hit, to start the form with; never stored from here.
// address: Google's, shown while the item is being added; never stored.
export type Draft = { position: LatLng; googlePlaceId?: string; name?: string; address?: string };

// The Google fields for a searched position, or the Member's own for a tap. Places and Stays store the same ones.
export const positionFields = (d: Draft) =>
  d.googlePlaceId
    ? { googlePlaceId: d.googlePlaceId, position: d.position, positionSource: "google", positionFetchedAt: serverTimestamp() }
    : { position: d.position, positionSource: "member" };

// The background refresh: a plain updateDoc, not editChild, because it is not a Member edit (positionRefresh() in trip.rules).
// Google answering "no such place" removes the position and its fetch time, keeping the place ID and the Google source,
// so the item is listed as unplaced. A thrown error (network, quota) removes them only once the position has expired:
// a due one may still be stored for up to 5 more days, and the next open retries it.
// Closed places are not caught: businessStatus is not an Essentials field, so a closed place keeps refreshing. Members fix
// it with Change place.
export async function refreshPosition(db: Firestore, google: GoogleAdapter, tripId: string, kind: PositionKind, item: Item, expired: boolean) {
  const ref = doc(db, "trips", tripId, kind, item.id);
  const drop = () => updateDoc(ref, { position: deleteField(), positionFetchedAt: deleteField() });
  let found;
  try {
    found = item.googlePlaceId ? await google.getPlaceLocation(item.googlePlaceId, { refresh: true }) : null;
  } catch (e) {
    if (expired) await drop();
    throw e;
  }
  if (!found) return drop();
  return updateDoc(ref, {
    position: found.location,
    positionFetchedAt: serverTimestamp(),
    ...(found.id !== item.googlePlaceId && { googlePlaceId: found.id }),
  });
}

// Change place (a search hit), or Not on Google (a tap: the Google ID and fetch time go). Name and note stay.
export const changePlace = (db: Firestore, tripId: string, kind: PositionKind, id: string, email: string, draft: Draft) =>
  editChild(db, tripId, kind, id, email, {
    ...positionFields(draft),
    ...(!draft.googlePlaceId && { googlePlaceId: deleteField(), positionFetchedAt: deleteField() }),
  });

// A drag or Move pin: the Member's own position. The Google ID and a Stay's precision stay; the fetch time must go with
// the 'member' source in the same write (validPlace()/validStay()).
export const movePin = (db: Firestore, tripId: string, kind: PositionKind, id: string, email: string, position: LatLng) =>
  editChild(db, tripId, kind, id, email, { position, positionSource: "member", positionFetchedAt: deleteField() });
