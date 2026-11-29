import { useState } from "react";
import type { Firestore } from "firebase/firestore";
import { addChild, deleteChild, editChild } from "../children";
import { editFooter } from "../editFooter";
import { errorText } from "../errorText";
import type { LatLng } from "../google/adapter";
import { Glyph, type Interest } from "../interests/InterestsPanel";
import { FixButtons, PickPosition, type FixMode } from "../positions/FixPosition";
import { positionFields, type Draft } from "../positions/positions";
import { mapsLink, pinLook, type Place } from "./places";

type Fields = { name: string; interestId: string; note: string };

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
