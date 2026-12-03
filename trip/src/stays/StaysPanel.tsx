import { useRef, useState, type ReactNode } from "react";
import { deleteField, type Firestore } from "firebase/firestore";
import { addChild, deleteChild, editChild } from "../children";
import { editFooter } from "../editFooter";
import { errorText } from "../errorText";
import type { LatLng } from "../google/adapter";
import { FixButtons, PickPosition, type FixMode } from "../positions/FixPosition";
import { positionFields, type Draft } from "../positions/positions";
import { dateRange } from "../dates";
import { DeleteButton } from "../DeleteButton";
import { PinLock, useFlip } from "../toggles";
import { Field, FormActions, FormHead, Icon, ICON, focusInvalid, type Errors } from "../form";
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
      <PickPosition label="Add Stay" what="Stay" near={near} onDraft={onDraft} onCancel={onCancel}>
        <Field label="Listing link" hint={linkFacts(link) ?? "Optional. A Booking.com or Airbnb link fills in the dates and guests."}>
          <input type="url" inputMode="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste a Booking.com, Airbnb or other link" />
        </Field>
      </PickPosition>
    );
  const blank = { link: "", name: draft.name ?? "", checkIn: dates.startDate, checkOut: dates.endDate, guests: "", total: "", note: "" };
  return (
    <StayForm
      title="New Stay"
      needsSignal
      source={draft.googlePlaceId
        ? <><Icon d={ICON.place} /> On Google{draft.address && ` · ${draft.address}`}</>
        : <><Icon d={ICON.touch} /> A pin you dropped on the map</>}
      initial={link ? withLink(blank, link) : blank}
      onCancel={onCancel}
      onSave={async (f) => {
        const fields = { ...stayDoc(f), precision: parseStayLink(f.link).precision, ...positionFields(draft) };
        onAdded((await addChild(db, tripId, "stays", email, fields)).id);
      }}
    />
  );
}

// What a pasted link told the form, shown under the field so its quiet fill-in is visible: "Airbnb · 2–4 May · 3 guests".
function linkFacts(link: string) {
  const { source, checkIn, checkOut, guests } = parseStayLink(link);
  if (!source) return null;
  const facts = [source, checkIn && checkOut && dateRange(checkIn, checkOut), guests && (guests === 1 ? "1 guest" : `${guests} guests`)];
  return (
    <>
      <Icon d={ICON.link} /> {facts.filter(Boolean).join(" · ")}
    </>
  );
}

function StayForm({ title, source, initial, onSave, onCancel, needsSignal }: {
  title: string;
  source?: ReactNode;
  initial: Form;
  onSave: (f: Form) => Promise<unknown>;
  onCancel: () => void;
  needsSignal?: boolean;
}) {
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  // Changing a field clears its error; the rest stay until the next Save.
  const set = (k: keyof Form) => (e: { target: { value: string } }) => {
    setF({ ...f, [k]: e.target.value });
    if (errors[k]) setErrors({ ...errors, [k]: undefined });
  };
  const stayNights = f.checkIn && f.checkOut && f.checkOut > f.checkIn ? nights(f.checkIn, f.checkOut) : null;
  const night = f.total ? perNightCents(Math.round(Number(f.total) * 100), f.checkIn, f.checkOut) : null;
  const check = (): Errors => ({
    ...(!f.name.trim() && { name: "Give the Stay a name." }),
    ...(f.checkIn && f.checkOut && f.checkOut <= f.checkIn && { checkOut: "Check-out must be after check-in" }),
    ...(f.guests !== "" && !(Number(f.guests) >= 1) && { guests: "At least 1 guest." }),
    ...(f.total !== "" && !(Number(f.total) >= 0) && { total: "A price of 0 or more." }),
  });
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
        onSave(f).catch((err) => setError(`Could not save: ${errorText(err)}`));
      }}
    >
      <FormHead title={title} source={source} />
      <Field label="Name" error={errors.name}>
        <input value={f.name} onChange={set("name")} required autoComplete="off" />
      </Field>
      <Field label="Listing link" hint={linkFacts(f.link) ?? undefined}>
        <input type="url" inputMode="url" value={f.link} onChange={(e) => setF(withLink(f, e.target.value))} placeholder="Paste a Booking.com, Airbnb or other link" />
      </Field>
      <fieldset className="subsection">
        <legend>Dates</legend>
        <div className="pair">
          <Field label="Check-in">
            <input type="date" value={f.checkIn} onChange={set("checkIn")} />
          </Field>
          <Field label="Check-out" error={errors.checkOut} hint={stayNights ? (stayNights === 1 ? "1 night" : `${stayNights} nights`) : undefined}>
            <input type="date" min={f.checkIn || undefined} value={f.checkOut} onChange={set("checkOut")} />
          </Field>
        </div>
      </fieldset>
      <div className="pair">
        <Field label="Guests" error={errors.guests}>
          <input type="number" inputMode="numeric" min={1} step={1} value={f.guests} onChange={set("guests")} />
        </Field>
        <Field label="Total price" prefix="€" error={errors.total} hint={night !== null ? `${euros(night)} a night` : undefined}>
          <input type="number" inputMode="decimal" min={0} step={0.01} value={f.total} onChange={set("total")} />
        </Field>
      </div>
      <Field label="Note">
        <textarea value={f.note} onChange={set("note")} rows={2} placeholder="Check-in time, door code, who booked it" />
      </Field>
      {error && <p role="alert" className="field-error">{error}</p>}
      <FormActions onCancel={onCancel} needsSignal={needsSignal} />
    </form>
  );
}

// The Stay card, shown in the pin's info window. The source is derived from the link here, never stored.
// onSyncError: an edit the server rejected after the card let it go (the Stay was deleted, or the Member removed).
export function StayCard({ db, tripId, email, memberEmails, stay, onDeleted, onFix, onSyncError }: {
  db: Firestore;
  tripId: string;
  email: string;
  memberEmails: string[];
  stay: Stay;
  onDeleted: () => void;
  onFix: (mode: FixMode) => void;
  onSyncError: (name: string, e: unknown) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const failed = (what: string) => (e: unknown) => setError(`Could not ${what}: ${errorText(e)}`);
  const { flip, notice } = useFlip((fields) => editChild(db, tripId, "stays", stay.id, email, fields), (e) => onSyncError(stay.name, e));
  const { link, checkIn, checkOut, guests, totalPriceCents } = stay;
  const perNight = perNightCents(totalPriceCents, checkIn, checkOut);

  if (editing)
    return (
      <StayForm
        title={`Edit ${stay.name}`}
        source={stay.googlePlaceId ? <><Icon d={ICON.place} /> On Google</> : <><Icon d={ICON.touch} /> Placed by hand</>}
        initial={{
          link: link ?? "", name: stay.name, checkIn: checkIn ?? "", checkOut: checkOut ?? "", guests: guests?.toString() ?? "",
          total: totalPriceCents === undefined ? "" : String(totalPriceCents / 100), note: stay.note ?? "",
        }}
        onCancel={() => setEditing(false)}
        // Not awaited: offline the write resolves only once signal returns, so the form closes as soon as Firestore has it.
        onSave={async (f) => {
          editChild(db, tripId, "stays", stay.id, email, stayDoc(f, deleteField)).catch((e) => onSyncError(stay.name, e));
          setEditing(false);
        }}
      />
    );

  return (
    <article className="sheet place-card">
      <h2>{stay.name}</h2>
      {stay.pending && <p className="unsynced">Not synced</p>}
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
        <PinLock
          locked={!!stay.locked}
          onChange={(on) => flip({ locked: on || deleteField() }, { locked: stay.locked || deleteField() }, on ? "Pin locked." : "Pin unlocked.")}
        />
      </div>
      {notice}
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
