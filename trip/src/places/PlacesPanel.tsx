import { useId, useRef, useState, type ReactNode } from "react";
import { deleteField, type Firestore } from "firebase/firestore";
import { addChild, deleteChild, editChild, saveQueued, type SyncErrorHandler } from "../children";
import { DeleteButton } from "../DeleteButton";
import { editFooter } from "../editFooter";
import { errorText } from "../errorText";
import type { LatLng } from "../google/adapter";
import { Glyph, type Interest } from "../interests/InterestsPanel";
import { Mark } from "../interests/pictogram";
import { FixButtons, PickPosition, type FixMode } from "../positions/FixPosition";
import { positionFields, type Draft } from "../positions/positions";
import type { PlaceSort } from "./placeOrder";
import { mapsLink, pinLook, ratingText, type Place, type Rating } from "./places";
import { PinLock, useFlip } from "../toggles";
import { Min } from "../comparison/ComparisonPanel";
import { Field, FormActions, FormHead, Icon, ICON, focusInvalid, type Errors } from "../form";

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
          <Glyph {...i} /> {i.name}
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
        title="New Place"
      needsSignal
        source={draft.googlePlaceId
          ? <><Icon d={ICON.place} /> On Google{draft.address && ` · ${draft.address}`}</>
          : <><Icon d={ICON.touch} /> A pin you dropped on the map</>}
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

function PlaceForm({ title, source, interests, initial, onSave, onCancel, needsSignal }: {
  title: string;
  source?: ReactNode;
  interests: Interest[];
  initial: Fields;
  onSave: (fields: Saved) => Promise<unknown>;
  onCancel: () => void;
  needsSignal?: boolean;
}) {
  const [f, setF] = useState(initial);
  const rated = f.score.trim() !== "";
  // Most Places have no Rating yet, so its four fields wait behind a button and keep the form short.
  const [rating, showRating] = useState(rated);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  // Changing a field clears its error; the rest stay until the next Save.
  const set = (k: keyof Fields) => (e: { target: { value: string } }) => {
    setF({ ...f, [k]: e.target.value });
    if (errors[k]) setErrors({ ...errors, [k]: undefined });
  };
  const check = (): Errors => {
    const score = Number(f.score);
    return {
      ...(!f.name.trim() && { name: "Give the Place a name." }),
      ...(!f.interestId && { interestId: "Choose an Interest." }),
      ...(rated && (Number.isNaN(score) || score < 0 || score > 5) && { score: "A score from 0 to 5." }),
      ...(rated && f.count === "" && { count: "How many reviews?" }),
      ...(rated && !f.source.trim() && { source: "Where is the Rating from?" }),
      ...(rated && !f.takenOn && { takenOn: "Which month was it taken?" }),
    };
  };
  return (
    <form
      ref={form}
      className="sheet item-form"
      aria-label={title}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const found = check();
        setErrors(found);
        if (Object.keys(found).length) return focusInvalid(form);
        const { score, count, source, takenOn, ...rest } = f;
        const rating = rated ? { score: Number(score), count: Number(count), source: source.trim(), takenOn } : undefined;
        onSave({ ...rest, name: f.name.trim(), note: f.note.trim(), ...(rating && { rating }) }).catch((err) => setError(`Could not save: ${errorText(err)}`));
      }}
    >
      <FormHead title={title} source={source} />
      <Field label="Name" error={errors.name}>
        <input value={f.name} onChange={set("name")} required autoComplete="off" />
      </Field>
      <InterestPicker interests={interests} value={f.interestId} error={errors.interestId} onChange={(interestId) => set("interestId")({ target: { value: interestId } })} />
      <Field label="Note">
        <textarea value={f.note} onChange={set("note")} rows={2} placeholder="Opening hours, what to order, who suggested it" />
      </Field>
      {rating ? (
        <fieldset className="subsection">
          <legend>Rating</legend>
          <p className="field-hint">Leave the score blank for no Rating.</p>
          <div className="pair">
            <Field label="Score" error={errors.score}>
              <input type="number" inputMode="decimal" min="0" max="5" step="0.1" value={f.score} onChange={set("score")} placeholder="4.6" />
            </Field>
            <Field label="Reviews" error={errors.count}>
              <input type="number" inputMode="numeric" min="0" step="1" value={f.count} onChange={set("count")} placeholder="3246" />
            </Field>
            <Field label="Source" error={errors.source}>
              <input value={f.source} onChange={set("source")} placeholder="Google via Wanderlog" />
            </Field>
            <Field label="Taken" error={errors.takenOn}>
              <input type="month" value={f.takenOn} onChange={set("takenOn")} />
            </Field>
          </div>
        </fieldset>
      ) : (
        <button type="button" className="link add-more" onClick={() => showRating(true)}>
          + Add a Rating
        </button>
      )}
      {error && <p role="alert" className="field-error">{error}</p>}
      <FormActions onCancel={onCancel} needsSignal={needsSignal} />
    </form>
  );
}

// The Place's Interest as the same glyph chips as the map bar: one tap tags it, like the pin it will get.
function InterestPicker({ interests, value, error, onChange }: {
  interests: Interest[];
  value: string;
  error?: string;
  onChange: (id: string) => void;
}) {
  const id = useId();
  return (
    <div className="field">
      <span className="field-label" id={`${id}-label`}>
        Interest
      </span>
      <div className="chips" role="radiogroup" aria-labelledby={`${id}-label`} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}>
        {[...interests].sort(byName).map((i) => (
          <button key={i.id} type="button" role="radio" aria-checked={i.id === value} className="chip" onClick={() => onChange(i.id)}>
            <Glyph {...i} /> {i.name}
          </button>
        ))}
      </div>
      {!interests.length && <small className="field-hint">No Interests yet: add one from the Trip menu first.</small>}
      {error && <small id={`${id}-error`} className="field-error" role="alert">{error}</small>}
    </div>
  );
}

// The Place card, shown in the pin's info window. Any Member edits or deletes the Place.
// children: the minutes table, shown right under the Place's facts and above its actions.
// onSyncError: an edit the server rejected after the card let it go (the Place was deleted, or the Member removed).
export function PlaceCard({ db, tripId, email, memberEmails, place, interests, onDeleted, onFix, onSyncError, children }: {
  db: Firestore;
  tripId: string;
  email: string;
  memberEmails: string[];
  place: Place & { position: LatLng };
  interests: Interest[];
  onDeleted: () => void;
  onFix: (mode: FixMode) => void;
  onSyncError: SyncErrorHandler;
  children?: ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const failed = (what: string) => (e: unknown) => setError(`Could not ${what}: ${errorText(e)}`);
  const { flip, notice } = useFlip((fields) => editChild(db, tripId, "places", place.id, email, fields), (e) => onSyncError(place.name, e));
  const look = pinLook(place, interests);
  const known = interests.some((i) => i.id === place.interestId);

  if (editing)
    return (
      <PlaceForm
        title={`Edit ${place.name}`}
        source={place.googlePlaceId ? <><Icon d={ICON.place} /> On Google</> : <><Icon d={ICON.touch} /> Placed by hand</>}
        interests={interests}
        initial={{ name: place.name, interestId: known ? place.interestId : "", note: place.note ?? "", ...ratingFields(place.rating) }}
        onCancel={() => setEditing(false)}
        onSave={async (fields) =>
          saveQueued(editChild(db, tripId, "places", place.id, email, { ...fields, rating: fields.rating ?? deleteField() }), place.name, onSyncError, () => setEditing(false))
        }
      />
    );

  return (
    <article className="sheet place-card">
      <h2>{place.name}</h2>
      {place.pending && <p className="unsynced">Not synced</p>}
      <p>
        <span className="glyph" style={{ background: look.color }} aria-hidden>
          <Mark {...look} />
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
        <span>
          {/* The Rating column: the must-see star drawn as a Pictogram, not a text glyph. */}
          <Mark glyph="" pictogram="must-see" />
        </span>
      </div>
      <ol className="stay-list">
        {shown.map((p) => {
          const look = pinLook(p, interests);
          return (
            <li key={p.id}>
              <button className="place-row" aria-current={p.id === openId || undefined} onClick={() => onChoose(p)}>
                <span className="glyph" style={{ background: look.color }} aria-hidden>
                  <Mark {...look} />
                </span>
                <strong>
                  {p.name} {p.pending && <span className="unsynced">not synced</span>}
                </strong>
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
