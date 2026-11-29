import { useState, type ReactNode } from "react";
import { serverTimestamp, type Firestore } from "firebase/firestore";
import { addChild, deleteChild, editChild } from "../children";
import { editFooter } from "../editFooter";
import { useGoogle, type LatLng, type PlaceHit } from "../google/adapter";
import { Glyph, type Interest } from "../interests/InterestsPanel";
import { mapsLink, pinLook, type Place } from "./places";

// Where a new Place goes: a picked search hit (Google's ID and position) or a map tap (the Member's own position).
export type Draft = { position: LatLng; googlePlaceId?: string };
type Fields = { name: string; interestId: string; note: string };

export const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

export function InterestChips({ interests, hidden, onToggle }: {
  interests: Interest[];
  hidden: string[];
  onToggle: (id: string) => void;
}) {
  return (
    <div className="chips" aria-label="Show Interests">
      {[...interests].sort(byName).map((i) => (
        <button key={i.id} className="chip" aria-pressed={!hidden.includes(i.id)} onClick={() => onToggle(i.id)}>
          <Glyph name={i.name} color={i.color} /> {i.name}
        </button>
      ))}
    </div>
  );
}

// Search Google, or tap the map (the tap arrives as `draft` from TripView), then type the Place's own fields.
export function AddPlace({ db, tripId, email, interests, near, draft, onDraft, onAdded, onCancel }: {
  db: Firestore;
  tripId: string;
  email: string;
  interests: Interest[];
  near?: LatLng;
  draft: Draft | null;
  onDraft: (d: Draft) => void;
  onAdded: (id: string) => void;
  onCancel: () => void;
}) {
  if (draft)
    return (
      <PlaceForm
        title={draft.googlePlaceId ? "New Place from search" : "New Place from your tap"}
        interests={interests}
        initial={{ name: "", interestId: "", note: "" }}
        onCancel={onCancel}
        onSave={async (fields) => onAdded((await addChild(db, tripId, "places", email, { ...fields, ...positionFields(draft) })).id)}
      />
    );
  return <PickPosition label="Add Place" what="Place" near={near} onDraft={onDraft} onCancel={onCancel} />;
}

// The Google fields for a searched position, or the Member's own for a tap. Places and Stays store the same ones.
export const positionFields = (d: Draft) =>
  d.googlePlaceId
    ? { googlePlaceId: d.googlePlaceId, position: d.position, positionSource: "google", positionFetchedAt: serverTimestamp() }
    : { position: d.position, positionSource: "member" };

// The first step of adding a Place or a Stay: pick a Google search hit, or tap the map (TripView passes the tap on).
// Change place reuses it with the name as the query and `alternative` (Not on Google) in place of the tap hint.
export function PickPosition({ label, what, near, onDraft, onCancel, initialQuery = "", alternative }: {
  label: string;
  what: string;
  near?: LatLng;
  onDraft: (d: Draft) => void;
  onCancel: () => void;
  initialQuery?: string;
  alternative?: ReactNode;
}) {
  const google = useGoogle();
  const [query, setQuery] = useState(initialQuery);
  const [hits, setHits] = useState<PlaceHit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const attempt = (what: () => Promise<unknown>) => what().then(() => setError(null), (e) => setError(errorText(e)));

  return (
    <section className="sheet" aria-label={label}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          attempt(async () => setHits(await google.searchPlaces(query.trim(), near)));
        }}
      >
        <label>
          Search Places <input value={query} onChange={(e) => setQuery(e.target.value)} required />
        </label>{" "}
        <button type="submit">Search</button>
      </form>
      {hits?.length === 0 && <p>No matches. Tap the map instead.</p>}
      {hits && hits.length > 0 && (
        <ul className="hits">
          {hits.map((h) => (
            <li key={h.id}>
              <button
                onClick={() =>
                  attempt(async () => {
                    const found = await google.getPlaceLocation(h.id);
                    if (!found) throw new Error("Google no longer knows that place");
                    onDraft({ googlePlaceId: found.id, position: found.location });
                  })
                }
              >
                {h.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      {alternative ?? <p>Or tap the map where the {what} is.</p>}
      {error && <p role="alert">{error}</p>}
      <button onClick={onCancel}>Cancel</button>
    </section>
  );
}

// Correcting a match from a Place or Stay card: search again (Change place), or tap a new position (Move pin).
export type FixMode = "change" | "move";
export const FixButtons = ({ onFix }: { onFix: (mode: FixMode) => void }) => (
  <>
    <button onClick={() => onFix("change")}>Change place</button> <button onClick={() => onFix("move")}>Move pin</button>
  </>
);

function PlaceForm({ title, interests, initial, onSave, onCancel }: {
  title: string;
  interests: Interest[];
  initial: Fields;
  onSave: (fields: Fields) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [f, setF] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="sheet"
      aria-label={title}
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ ...f, name: f.name.trim(), note: f.note.trim() }).catch((err) => setError(`Could not save: ${errorText(err)}`));
      }}
    >
      <strong>{title}</strong>
      <label>
        Name <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
      </label>
      <label>
        Interest{" "}
        <select aria-label="Interest" value={f.interestId} onChange={(e) => setF({ ...f, interestId: e.target.value })} required>
          <option value="">Choose…</option>
          {[...interests].sort(byName).map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Note <textarea value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
      </label>
      {error && <p role="alert">{error}</p>}
      <div>
        <button type="submit">Save</button>{" "}
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

// The Place card, shown in the pin's info window. Any Member edits or deletes the Place.
export function PlaceCard({ db, tripId, email, memberEmails, place, interests, onDeleted, onFix }: {
  db: Firestore;
  tripId: string;
  email: string;
  memberEmails: string[];
  place: Place & { position: LatLng };
  interests: Interest[];
  onDeleted: () => void;
  onFix: (mode: FixMode) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const look = pinLook(place, interests);
  const known = interests.some((i) => i.id === place.interestId);

  if (editing)
    return (
      <PlaceForm
        title={`Edit ${place.name}`}
        interests={interests}
        initial={{ name: place.name, interestId: known ? place.interestId : "", note: place.note ?? "" }}
        onCancel={() => setEditing(false)}
        onSave={(fields) => editChild(db, tripId, "places", place.id, email, fields).then(() => setEditing(false))}
      />
    );

  return (
    <article className="sheet place-card">
      <h2>{place.name}</h2>
      <p>
        <span className="glyph" style={{ background: look.color }} aria-hidden>
          {look.glyph}
        </span>{" "}
        {look.interest}
      </p>
      {place.note && <p>{place.note}</p>}
      <a href={mapsLink(place)} target="_blank" rel="noreferrer">
        Open in Google Maps ↗
      </a>
      {error && <p role="alert">{error}</p>}
      <div>
        <button onClick={() => setEditing(true)}>Edit</button>{" "}
        <button
          onClick={() =>
            deleteChild(db, tripId, "places", place.id).then(onDeleted, (e) => setError(`Could not delete: ${errorText(e)}`))
          }
        >
          Delete
        </button>{" "}
        <FixButtons onFix={onFix} />
      </div>
      <small>{editFooter({ ...place, memberEmails, now: new Date() })}</small>
    </article>
  );
}
