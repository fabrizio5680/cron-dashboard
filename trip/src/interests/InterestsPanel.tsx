import { useState } from "react";
import type { Firestore } from "firebase/firestore";
import { addChild, deleteChild, editChild } from "../children";
import { editFooter, type Authorship } from "../editFooter";
import { SignalButton } from "../online";
import { clashWith, glyphFor, PALETTE, pickColour } from "./colour";

export type Interest = Authorship & { id: string; name: string; color: string };

// Names are unique per Trip ignoring case; the rules can't check across docs, so the app does.
const taken = (interests: Interest[], name: string, exceptId?: string) =>
  interests.find((i) => i.id !== exceptId && i.name.toLowerCase() === name.toLowerCase());

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function Glyph({ name, color }: { name: string; color: string }) {
  return (
    <span className="glyph" style={{ background: color }} aria-hidden>
      {glyphFor(name)}
    </span>
  );
}

// onSyncError: a rename the server rejected after the sheet closed.
export function InterestsPanel({ db, tripId, email, memberEmails, interests, placeInterestIds, onSyncError }: {
  db: Firestore;
  tripId: string;
  email: string;
  memberEmails: string[];
  interests: Interest[];
  placeInterestIds: (string | undefined)[];
  onSyncError: (name: string, e: unknown) => void;
}) {
  // By id, so the sheet shows the live doc (its footer included) and closes if someone else deletes it.
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = interests.find((i) => i.id === editingId);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (editing)
    return (
      <InterestSheet
        key={editing.id}
        interest={editing}
        others={interests.filter((i) => i.id !== editing.id)}
        footer={editFooter({ ...editing, memberEmails, now: new Date() })}
        usedBy={placeInterestIds.filter((id) => id === editing.id).length}
        // Not awaited: offline the write resolves only once signal returns, so the sheet closes as soon as Firestore has it.
        onSave={async (fields) => {
          editChild(db, tripId, "interests", editing.id, email, fields).catch((e) => onSyncError(editing.name, e));
          setEditingId(null);
        }}
        onDelete={() => deleteChild(db, tripId, "interests", editing.id).then(() => setEditingId(null))}
        onCancel={() => setEditingId(null)}
      />
    );

  const add = async () => {
    const trimmed = name.trim();
    const clash = taken(interests, trimmed);
    if (clash) return setError(`There is already an Interest named ${clash.name}`);
    setError(null);
    try {
      await addChild(db, tripId, "interests", email, { name: trimmed, color: pickColour(interests, trimmed) });
      setName("");
    } catch (e) {
      setError(`Could not add: ${errorText(e)}`);
    }
  };

  return (
    <section className="sheet" aria-label="Interests">
      <ul className="interests">
        {[...interests].sort((a, b) => a.name.localeCompare(b.name)).map((i) => (
          <li key={i.id}>
            <Glyph name={i.name} color={i.color} /> <button onClick={() => setEditingId(i.id)}>{i.name}</button>
          </li>
        ))}
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label>
          New Interest <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>{" "}
        <SignalButton type="submit">Add</SignalButton>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

function InterestSheet({ interest, others, footer, usedBy, onSave, onDelete, onCancel }: {
  interest: Interest;
  others: Interest[];
  footer: string;
  usedBy: number;
  onSave: (fields: { name: string; color: string }) => Promise<unknown>;
  onDelete: () => Promise<unknown>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(interest.name);
  const [color, setColor] = useState(interest.color);
  const [error, setError] = useState<string | null>(null);
  const looksLike = clashWith(others, name.trim(), color);

  const attempt = (what: () => Promise<unknown>) => what().catch((e) => setError(`Could not save: ${errorText(e)}`));
  const save = () => {
    const trimmed = name.trim();
    const clash = taken(others, trimmed);
    if (clash) return setError(`There is already an Interest named ${clash.name}`);
    attempt(() => onSave({ name: trimmed, color }));
  };
  const remove = () => {
    if (usedBy) return setError(usedBy === 1 ? "1 Place uses this, so move it first" : `${usedBy} Places use this, so move them first`);
    attempt(onDelete);
  };

  return (
    <form
      className="sheet"
      aria-label={`Edit ${interest.name}`}
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <label>
        Name <input value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <fieldset className="swatches">
        <legend>Colour</legend>
        {PALETTE.map((c) => (
          <label key={c} className="swatch" style={{ background: c }}>
            <input type="radio" name="color" aria-label={c} checked={c === color} onChange={() => setColor(c)} />
          </label>
        ))}
      </fieldset>
      <p>
        Pin: <Glyph name={name} color={color} />
      </p>
      {/* A clash is allowed on purpose; it only warns. */}
      {looksLike && <p className="warning">Looks the same as {looksLike.name}</p>}
      {error && <p role="alert">{error}</p>}
      <div>
        <button type="submit">Save</button>{" "}
        <SignalButton type="button" onClick={remove}>
          Delete
        </SignalButton>{" "}
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
      <small>{footer}</small>
    </form>
  );
}
