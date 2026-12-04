import {
  addDoc, collection, deleteDoc, doc, getDocs, serverTimestamp, updateDoc, writeBatch,
  type DocumentSnapshot, type Firestore,
} from "firebase/firestore";
import type { Authorship } from "./editFooter";

// Places, Stays and Interests share these write paths, matching childCreate() and memberEdit() in firebase/trip.rules.
export type ChildKind = "places" | "stays" | "interests";

const kindOf = (db: Firestore, tripId: string, kind: ChildKind) => collection(db, "trips", tripId, kind);

// The create stamp: the rules fix addedBy to the caller and addedAt to server time, and forbid edit fields.
export const added = (email: string) => ({ addedBy: email, addedAt: serverTimestamp() });

export const addChild = (db: Firestore, tripId: string, kind: ChildKind, email: string, fields: object) =>
  addDoc(kindOf(db, tripId, kind), { ...fields, ...added(email) });

// A Member edit. The position refresh (ticket 24) must not use this: it is not an edit.
export const editChild = (db: Firestore, tripId: string, kind: ChildKind, id: string, email: string, fields: object) =>
  updateDoc(doc(db, "trips", tripId, kind, id), { ...fields, editedBy: email, editedAt: serverTimestamp() });

// Told about an edit the server rejected after its form closed (the item was deleted, or the Member removed).
export type SyncErrorHandler = (name: string, e: unknown) => void;

// Saves a Member edit without awaiting it: offline the write resolves only once signal returns, so the form closes as
// soon as Firestore has it, and a later rejection goes to onSyncError under the item's name.
export function saveQueued(edit: Promise<unknown>, name: string, onSyncError: SyncErrorHandler, close: () => void) {
  edit.catch((e) => onSyncError(name, e));
  close();
}

export const deleteChild = (db: Firestore, tripId: string, kind: ChildKind, id: string) => deleteDoc(doc(db, "trips", tripId, kind, id));

// A listener doc as a plain object with its id; a pending server time reads as an estimate, editedAt and positionFetchedAt as Dates.
// pending: this device has a write to it the server hasn't confirmed (listen with includeMetadataChanges to see it clear).
const date = (d: DocumentSnapshot, field: string): Date | undefined => d.get(field, { serverTimestamps: "estimate" })?.toDate();
export const readChild = <T>(d: DocumentSnapshot) =>
  ({
    ...d.data({ serverTimestamps: "estimate" }), id: d.id, editedAt: date(d, "editedAt"), positionFetchedAt: date(d, "positionFetchedAt"),
    pending: d.metadata.hasPendingWrites,
  }) as unknown as T & Authorship & { id: string; pending: boolean };

// Fresh Interest docs in `to`, added by the copier, keeping names, colours and Pictograms. One batch: a Trip has far fewer than 500.
export async function copyInterests(db: Firestore, from: string, to: string, email: string) {
  const source = await getDocs(kindOf(db, from, "interests"));
  const batch = writeBatch(db);
  source.docs.forEach((d) => batch.set(doc(kindOf(db, to, "interests")), { name: d.get("name"), color: d.get("color"), ...(d.get("pictogram") && { pictogram: d.get("pictogram") }), ...added(email) }));
  await batch.commit();
}
