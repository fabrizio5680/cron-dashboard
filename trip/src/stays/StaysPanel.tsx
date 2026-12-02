import { useState } from "react";
import { deleteField, type Firestore } from "firebase/firestore";
import { addChild, deleteChild, editChild } from "../children";
import { editFooter } from "../editFooter";
import { errorText } from "../errorText";
import type { LatLng } from "../google/adapter";
import { FixButtons, PickPosition, type FixMode } from "../positions/FixPosition";
import { positionFields, type Draft } from "../positions/positions";
import { dateRange } from "../dates";
import { DeleteButton } from "../DeleteButton";
import { euros, nights, parseStayLink, perNightCents, staySearchLinks, type Stay } from "./stays";

// Every field as typed; empty optional ones are left out on create and deleted on edit.
type Form = { link: string; name: string; checkIn: string; checkOut: string; guests: string; total: string; note: string };

// What a Booking.com or Airbnb link's URL says (dates, guests) laid over the form; the Member can still change it.
function withLink(f: Form, link: string): Form {
  const { checkIn, checkOut, guests } = parseStayLink(link);
  return { ...f, link, ...(checkIn && { checkIn }), ...(checkOut && { checkOut }), ...(guests && { guests: String(guests) }) };
}

function stayDoc(f: Form, missing?: () => unknown) {
  const optional = {
    link: f.link.trim(),
    checkIn: f.checkIn,
    checkOut: f.checkOut,
    guests: f.guests && Number(f.guests),
    totalPriceCents: f.total && Math.round(Number(f.total) * 100),
  };
  const kept = Object.entries(optional).flatMap(([k, v]) => (v !== "" ? [[k, v]] : missing ? [[k, missing()]] : []));
  return { name: f.name.trim(), note: f.note.trim(), ...Object.fromEntries(kept) };
}

// Paste the listing link (optional) and pick a position like a Place, then type the Stay. Its link sets the starting
// precision, once, here. The form starts with Google's name for a searched Stay and the Trip's dates (`dates`) as
// check-in and check-out, unless the link says other dates.
// The link comes first: a Member coming back from Find Stays has it on the clipboard.
export function AddStay({ db, tripId, email, dates, near, draft, onDraft, onAdded, onCancel }: {
  db: Firestore;
  tripId: string;
  email: string;
  dates: { startDate: string; endDate: string };
  near?: LatLng;
  draft: Draft | null;
  onDraft: (d: Draft) => void;
  onAdded: (id: string) => void;
  onCancel: () => void;
}) {
  const [link, setLink] = useState("");
  if (!draft)
    return (
      <div className="sheet item-form">
        <label>
          Link <input type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Booking.com, Airbnb or any listing (optional)" />
        </label>
        <PickPosition label="Add Stay" what="Stay" near={near} onDraft={onDraft} onCancel={onCancel} />
      </div>
    );
  const blank = { link: "", name: draft.name ?? "", checkIn: dates.startDate, checkOut: dates.endDate, guests: "", total: "", note: "" };
  return (
    <StayForm
      title={draft.googlePlaceId ? "New Stay from search" : "New Stay from your tap"}
      initial={link ? withLink(blank, link) : blank}
      onCancel={onCancel}
      onSave={async (f) => {
        const fields = { ...stayDoc(f), precision: parseStayLink(f.link).precision, ...positionFields(draft) };
        onAdded((await addChild(db, tripId, "stays", email, fields)).id);
      }}
    />
  );
}

function StayForm({ title, initial, onSave, onCancel }: {
  title: string;
  initial: Form;
  onSave: (f: Form) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [f, setF] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const field = (key: keyof Form, label: string, type = "text", extra = {}) => (
    <label>
      {label} <input type={type} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} {...extra} />
    </label>
  );
  return (
    <form
      className="sheet item-form"
      aria-label={title}
      onSubmit={(e) => {
        e.preventDefault();
        if (f.checkIn && f.checkOut && f.checkOut <= f.checkIn) return setError("Check-out must be after check-in");
        onSave(f).catch((err) => setError(`Could not save: ${errorText(err)}`));
      }}
    >
      <strong>{title}</strong>
      <label>
        Link <input type="url" value={f.link} onChange={(e) => setF(withLink(f, e.target.value))} placeholder="Booking.com, Airbnb or any listing" />
      </label>
      {field("name", "Name", "text", { required: true })}
      <div className="pair">
        {field("checkIn", "Check-in", "date")}
        {field("checkOut", "Check-out", "date")}
      </div>
      <div className="pair">
        {field("guests", "Guests", "number", { min: 1, step: 1 })}
        {field("total", "Total price (€)", "number", { min: 0, step: 0.01 })}
      </div>
      <label>
        Note <textarea value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
      </label>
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

// The Stay card, shown in the pin's info window. The source is derived from the link here, never stored.
export function StayCard({ db, tripId, email, memberEmails, stay, onDeleted, onFix }: {
  db: Firestore;
  tripId: string;
  email: string;
  memberEmails: string[];
  stay: Stay;
  onDeleted: () => void;
  onFix: (mode: FixMode) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const failed = (what: string) => (e: unknown) => setError(`Could not ${what}: ${errorText(e)}`);
  // A box saves for every Member on one tap, so each save says what changed and offers the way back.
  const [undo, setUndo] = useState<{ text: string; back: Record<string, unknown> } | null>(null);
  const flip = (fields: Record<string, unknown>, back: Record<string, unknown>, text: string) =>
    editChild(db, tripId, "stays", stay.id, email, fields).then(() => setUndo({ text, back }), failed("save"));
  const { link, checkIn, checkOut, guests, totalPriceCents } = stay;
  const perNight = perNightCents(totalPriceCents, checkIn, checkOut);

  if (editing)
    return (
      <StayForm
        title={`Edit ${stay.name}`}
        initial={{
          link: link ?? "", name: stay.name, checkIn: checkIn ?? "", checkOut: checkOut ?? "", guests: guests?.toString() ?? "",
          total: totalPriceCents === undefined ? "" : String(totalPriceCents / 100), note: stay.note ?? "",
        }}
        onCancel={() => setEditing(false)}
        onSave={(f) => editChild(db, tripId, "stays", stay.id, email, stayDoc(f, deleteField)).then(() => setEditing(false))}
      />
    );

  return (
    <article className="sheet place-card">
      <h2>{stay.name}</h2>
      {link && (
        <p>
          <span>{parseStayLink(link).source}</span>{" "}
          <a href={link} target="_blank" rel="noreferrer">
            Open listing ↗
          </a>
        </p>
      )}
      {(checkIn || checkOut) && (
        <p>
          {dateRange(checkIn, checkOut)}
          {checkIn && checkOut && ` · ${nights(checkIn, checkOut)} nights`}
        </p>
      )}
      {guests !== undefined && <p>{guests === 1 ? "1 guest" : `${guests} guests`}</p>}
      {totalPriceCents !== undefined && (
        <p>
          {euros(totalPriceCents)} total{perNight !== null && ` · ${euros(perNight)} a night`}
        </p>
      )}
      <div className="toggles">
        <label className="toggle">
          <input
            type="checkbox"
            checked={stay.precision === "approximate"}
            onChange={(e) =>
              flip(
                { precision: e.target.checked ? "approximate" : "exact" },
                { precision: stay.precision },
                e.target.checked ? "Location marked approximate." : "Location marked exact.",
              )
            }
          />{" "}
          Approximate location (±400 m)
        </label>
        {/* Stored as true, or absent when not booked. */}
        <label className="toggle">
          <input
            type="checkbox"
            checked={!!stay.booked}
            onChange={(e) =>
              flip(
                { booked: e.target.checked || deleteField() },
                { booked: stay.booked || deleteField() },
                e.target.checked ? "Marked booked for everyone." : "No longer booked.",
              )
            }
          />{" "}
          Booked
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={!!stay.locked}
            onChange={(e) =>
              flip({ locked: e.target.checked || deleteField() }, { locked: stay.locked || deleteField() }, e.target.checked ? "Pin locked." : "Pin unlocked.")
            }
          />{" "}
          Pin locked
        </label>
      </div>
      {undo && (
        <p role="status" className="notice">
          {undo.text}{" "}
          <button
            className="link"
            onClick={() => editChild(db, tripId, "stays", stay.id, email, undo.back).then(() => setUndo(null), failed("undo"))}
          >
            Undo
          </button>
        </p>
      )}
      {stay.note && <p>{stay.note}</p>}
      {error && <p role="alert">{error}</p>}
      <div className="card-actions">
        <button onClick={() => setEditing(true)}>Edit</button> {!stay.locked && <FixButtons onFix={onFix} />}{" "}
        <DeleteButton name={stay.name} onDelete={() => deleteChild(db, tripId, "stays", stay.id).then(onDeleted, failed("delete"))} />
      </div>
      <small>{editFooter({ ...stay, memberEmails, now: new Date() })}</small>
    </article>
  );
}

// On a Place card: each site's own map of Stays near the Place, for the Trip's dates, where its prices per night show.
// A Stay found there is added by pasting its link into Add Stay.
export function FindStays({ at, dates }: { at: LatLng; dates: { startDate: string; endDate: string } }) {
  const links = staySearchLinks(at, dates);
  return (
    <p>
      Find Stays near here:{" "}
      <a href={links.airbnb} target="_blank" rel="noreferrer">
        Airbnb ↗
      </a>{" "}
      ·{" "}
      <a href={links.booking} target="_blank" rel="noreferrer">
        Booking.com ↗
      </a>
    </p>
  );
}
