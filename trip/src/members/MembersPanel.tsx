import { useState } from "react";
import { arrayRemove, arrayUnion, doc, updateDoc, type Firestore } from "firebase/firestore";
import { SignalButton } from "../online";
import { normaliseEmail } from "./email";

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

// The app sends no email: adding the address is the whole invite, and the Member sends the link themselves.
const inviteText = (tripId: string, tripName: string, email: string) =>
  `I added you to our Trip "${tripName}". Sign in with your Google account ${email} to open it: ${location.origin}/trips/${tripId}`;

export function MembersPanel({ db, tripId, tripName, email, memberEmails, createdBy }: {
  db: Firestore;
  tripId: string;
  tripName: string;
  email: string;
  memberEmails: string[];
  createdBy: string;
}) {
  const [input, setInput] = useState("");
  const [added, setAdded] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // arrayUnion keeps every entry (the add path); arrayRemove drops one (creator remove, or Leave for yourself).
  const write = (change: ReturnType<typeof arrayUnion>) => updateDoc(doc(db, "trips", tripId), { memberEmails: change });
  const attempt = (what: () => Promise<unknown>) => what().catch((e) => setError(`Could not save: ${errorText(e)}`));

  const add = () => {
    const next = normaliseEmail(input);
    setMessage(null);
    if (!next) return setError("That doesn't look like an email address");
    if (memberEmails.includes(next)) return setError(`${next} is already a Member`);
    setError(null);
    attempt(() =>
      write(arrayUnion(next)).then(() => {
        setInput("");
        setAdded(next);
      }),
    );
  };
  const copy = (to: string) =>
    navigator.clipboard.writeText(inviteText(tripId, tripName, to)).then(
      () => setMessage("Invite link copied"),
      (e) => setError(`Could not copy: ${errorText(e)}`),
    );

  return (
    <section className="sheet" aria-label="Members">
      <ul className="member-list">
        {memberEmails.map((m) => (
          <li key={m} data-initial={m[0].toUpperCase()}>
            <span>
              {m}
              {m === createdBy && <small> (creator)</small>}
            </span>
            {email === createdBy && m !== createdBy && (
              <>
                {" "}
                <SignalButton aria-label={`Remove ${m}`} onClick={() => attempt(() => write(arrayRemove(m)))}>
                  Remove
                </SignalButton>
              </>
            )}
          </li>
        ))}
      </ul>
      <form
        className="add-member"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label>
          Add by email <input type="text" inputMode="email" value={input} onChange={(e) => setInput(e.target.value)} required />
        </label>{" "}
        <SignalButton type="submit">Add</SignalButton>
      </form>
      {added && (
        <p>
          Added {added}. <button onClick={() => copy(added)}>Copy invite link</button>
        </p>
      )}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      {/* The creator is never offered Leave: a Trip never loses its creator. */}
      {email !== createdBy &&
        (confirmLeave ? (
          <p>
            Leave {tripName}? You lose access until someone adds you again.{" "}
            <SignalButton onClick={() => attempt(() => write(arrayRemove(email)))}>Yes, leave</SignalButton>{" "}
            <button onClick={() => setConfirmLeave(false)}>Cancel</button>
          </p>
        ) : (
          <SignalButton onClick={() => setConfirmLeave(true)}>Leave Trip</SignalButton>
        ))}
    </section>
  );
}
