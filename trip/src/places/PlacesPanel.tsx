import { useState, type ReactNode } from "react";
import { deleteField, type Firestore } from "firebase/firestore";
import { addChild, deleteChild, editChild } from "../children";
import { DeleteButton } from "../DeleteButton";
import { editFooter } from "../editFooter";
import { errorText } from "../errorText";
import type { LatLng } from "../google/adapter";
import { Glyph, type Interest } from "../interests/InterestsPanel";
import { FixButtons, PickPosition, type FixMode } from "../positions/FixPosition";
import { positionFields, type Draft } from "../positions/positions";
import type { PlaceSort } from "./placeOrder";
import { mapsLink, pinLook, ratingText, type Place, type Rating } from "./places";
import { PinLock, useFlip } from "../toggles";
import { Min } from "../comparison/ComparisonPanel";

// The Rating inputs are text while typed; a blank score means no Rating.
type RatingFields = { score: string; count: string; source: string; takenOn: string };
type Fields = { name: string; interestId: string; note: string } & RatingFields;
type Saved = { name: string; interestId: string; note: string; rating?: Rating };

const NO_RATING: RatingFields = { score: "", count: "", source: "", takenOn: "" };
const ratingFields = (r?: Rating): RatingFields =>
  r ? { score: String(r.score), count: String(r.count), source: r.source, takenOn: r.takenOn } : NO_RATING;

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
        initial={{ name: draft.name ?? "", interestId: "", note: "", ...NO_RATING }}
        onCancel={onCancel}
        // A Place matched on Google starts locked: Google's position is the right one, so a stray drag can't move it.
        onSave={async (fields) =>
          onAdded((await addChild(db, tripId, "places", email, { ...fields, ...positionFields(draft), ...(draft.googlePlaceId && { locked: true }) })).id)
        }
      />
    );
  return <PickPosition label="Add Place" what="Place" near={near} onDraft={onDraft} onCancel={onCancel} />;
}

function PlaceForm({ title, interests, initial, onSave, onCancel }: {
  title: string;
  interests: Interest[];
  initial: Fields;
  onSave: (fields: Saved) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [f, setF] = useState(initial);
  const rated = f.score.trim() !== "";
  // Most Places have no Rating yet, so its four fields wait behind a button and keep the form short.
  const [rating, showRating] = useState(rated);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="sheet item-form"
      aria-label={title}
      onSubmit={(e) => {
        e.preventDefault();
        const { score, count, source, takenOn, ...rest } = f;
        const rating = rated ? { score: Number(score), count: Number(count), source: source.trim(), takenOn } : undefined;
        onSave({ ...rest, name: f.name.trim(), note: f.note.trim(), ...(rating && { rating }) }).catch((err) => setError(`Could not save: ${errorText(err)}`));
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
      {rating ? (
      <fieldset>
        <legend>Rating (leave the score blank for none)</legend>
        <label>
          Score <input type="number" min="0" max="5" step="0.1" value={f.score} onChange={(e) => setF({ ...f, score: e.target.value })} />
        </label>{" "}
        <label>
          Reviews <input type="number" min="0" step="1" value={f.count} onChange={(e) => setF({ ...f, count: e.target.value })} required={rated} />
        </label>{" "}
        <label>
          Source <input value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} placeholder="Google via Wanderlog" required={rated} />
        </label>{" "}
        <label>
          Taken <input type="month" value={f.takenOn} onChange={(e) => setF({ ...f, takenOn: e.target.value })} required={rated} />
        </label>
      </fieldset>
      ) : (
        <button type="button" className="link" onClick={() => showRating(true)}>
          + Add a Rating
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="form-actions">
        <button type="submit">Save</button>{" "}
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

// The Place card, shown in the pin's info window. Any Member edits or deletes the Place.
// children: the minutes table, shown right under the Place's facts and above its actions.
export function PlaceCard({ db, tripId, email, memberEmails, place, interests, onDeleted, onFix, children }: {
  db: Firestore;
  tripId: string;
  email: string;
  memberEmails: string[];
  place: Place & { position: LatLng };
  interests: Interest[];
  onDeleted: () => void;
  onFix: (mode: FixMode) => void;
  children?: ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const failed = (what: string) => (e: unknown) => setError(`Could not ${what}: ${errorText(e)}`);
  const { flip, notice } = useFlip((fields) => editChild(db, tripId, "places", place.id, email, fields), failed);
  const look = pinLook(place, interests);
  const known = interests.some((i) => i.id === place.interestId);

  if (editing)
    return (
      <PlaceForm
        title={`Edit ${place.name}`}
        interests={interests}
        initial={{ name: place.name, interestId: known ? place.interestId : "", note: place.note ?? "", ...ratingFields(place.rating) }}
        onCancel={() => setEditing(false)}
        onSave={(fields) =>
          editChild(db, tripId, "places", place.id, email, { ...fields, rating: fields.rating ?? deleteField() }).then(() => setEditing(false))
        }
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
      {place.rating && <p>{ratingText(place.rating)}</p>}
      {place.note && <p>{place.note}</p>}
      {children}
      <a href={mapsLink(place)} target="_blank" rel="noreferrer">
        Open in Google Maps ↗
      </a>
      {error && <p role="alert">{error}</p>}
      <div className="toggles">
        <PinLock
          locked={!!place.locked}
          onChange={(on) => flip({ locked: on || deleteField() }, { locked: place.locked || deleteField() }, on ? "Pin locked." : "Pin unlocked.")}
        />
      </div>
      {notice}
      <div className="card-actions">
        <button onClick={() => setEditing(true)}>Edit</button> {!place.locked && <FixButtons onFix={onFix} />}{" "}
        <DeleteButton
          name={place.name}
          onDelete={() => deleteChild(db, tripId, "places", place.id).then(onDeleted, failed("delete"))}
        />
      </div>
      <small>{editFooter({ ...place, memberEmails, now: new Date() })}</small>
    </article>
  );
}

// The name filter shows once the list is longer than a glance.
const FIND_FROM = 10;

const SORTS: { sort: PlaceSort; label: string }[] = [
  { sort: "name", label: "A–Z" },
  { sort: "rating", label: "Rating" },
  { sort: "minutes", label: "Minutes" },
];

// The Places whose pins are on the map, in `places` order. A row shows the Interest glyph, the name, the minutes from
// the selected Stay (the pin label) and the Rating score. The row whose card is open is highlighted.
export function PlaceList({ places, interests, minutes, sort, onSort, minutesDisabled, openId, onChoose }: {
  places: Place[];
  interests: Interest[];
  minutes: (placeId: string) => string | undefined;
  sort: PlaceSort;
  onSort: (sort: PlaceSort) => void;
  minutesDisabled: boolean;
  openId?: string;
  onChoose: (place: Place) => void;
}) {
  const [find, setFind] = useState("");
  const shown = find.trim() ? places.filter((p) => p.name.toLocaleLowerCase().includes(find.trim().toLocaleLowerCase())) : places;
  return (
    <section className="place-list" aria-label="Places">
      {places.length > FIND_FROM && (
        <input type="search" className="find" aria-label="Find a Place" placeholder="Find a Place" value={find} onChange={(e) => setFind(e.target.value)} />
      )}
      {/* Always mounted, so the count is announced as the filter narrows. */}
      {places.length > FIND_FROM && (
        <p role="status" className={shown.length ? "sr-only" : "empty"}>
          {!find.trim() ? "" : shown.length ? `${shown.length} of ${places.length} Places` : `No Place called “${find.trim()}”.`}
        </p>
      )}
      {shown.length > 0 && (
      <>
      <div className="chips" aria-label="Sort Places">
        <span className="chips-label">Sort</span>
        {SORTS.map((s) => (
          <button key={s.sort} className="chip" aria-pressed={s.sort === sort} disabled={s.sort === "minutes" && minutesDisabled} onClick={() => onSort(s.sort)}>
            {s.label}
          </button>
        ))}
      </div>
      <div className="list-head" aria-hidden>
        <span>Place</span>
        <span>{minutesDisabled ? "" : "Min"}</span>
        <span>★</span>
      </div>
      <ol className="stay-list">
        {shown.map((p) => {
          const look = pinLook(p, interests);
          return (
            <li key={p.id}>
              <button className="place-row" aria-current={p.id === openId || undefined} onClick={() => onChoose(p)}>
                <span className="glyph" style={{ background: look.color }} aria-hidden>
                  {look.glyph}
                </span>
                <strong>{p.name}</strong>
                <small>{minutes(p.id) && <Min text={minutes(p.id)!} />}</small>
                <small>
                  {p.rating && (
                    <>
                      <span className="sr-only">rated </span>
                      {p.rating.score.toFixed(1)}
                    </>
                  )}
                </small>
              </button>
            </li>
          );
        })}
      </ol>
      </>
      )}
    </section>
  );
}
