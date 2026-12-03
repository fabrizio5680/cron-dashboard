import { useEffect, useRef, useState } from "react";
import { getRedirectResult, onAuthStateChanged, signOut, type Auth, type User } from "firebase/auth";
import { collection, doc, getDoc, onSnapshot, query, where, type Firestore } from "firebase/firestore";
import { copyInterests } from "./children";
import { dateRange } from "./dates";
import { InstallItem } from "./install";
import { SignalButton } from "./online";
import { googleSignIn } from "./signIn";
import { TripForm } from "./TripForm";
import { TripView } from "./TripView";
import { byStartDate, createTrip, preloads, type Trip } from "./trips";

// The only routes: "/" (Trip list) and "/trips/<id>" (Trip view or no-access). Links are full page loads.
const tripPath = (id: string) => `/trips/${id}`;

export function App({ auth, db }: { auth: Auth; db: Firestore }) {
  // undefined: Auth has not answered yet.
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => onAuthStateChanged(auth, setUser), [auth]);
  // The installed app signs in by redirect: its outcome arrives on this load. Success also reaches onAuthStateChanged.
  const [redirectError, setRedirectError] = useState<string | null>(null);
  useEffect(() => {
    getRedirectResult(auth).catch((e: Error) => setRedirectError(e.message));
  }, [auth]);

  if (user === undefined) return null;
  // Signed out: sign in first; the URL is kept, so a Trip link lands on the Trip afterwards.
  if (!user?.email)
    return (
      <main className="center sign-in">
        <h1>Trip map</h1>
        <p>
          {/^\/trips\//.test(location.pathname)
            ? "Sign in to open the Trip that was shared with you."
            : "Plan where to stay and what's close by, with the friends you're travelling with."}
        </p>
        <button className="primary" onClick={() => googleSignIn(auth)}>Sign in with Google</button>
        {redirectError && <p role="alert">Sign-in failed: {redirectError}</p>}
      </main>
    );
  const email = user.email.toLowerCase();
  const tripId = location.pathname.match(/^\/trips\/([^/]+)$/)?.[1];
  const out = () => signOut(auth);
  if (tripId)
    return <TripView key={email} db={db} id={tripId} email={email} onSignOut={out} noAccess={<NoAccess auth={auth} email={email} />} />;
  return (
    <main className="center">
      <header className="list-bar">
        <h1>Your Trips</h1>
        <span>{email}</span> <InstallItem className="text" /> <button className="text" onClick={out}>Sign out</button>
      </header>
      <TripList db={db} email={email} />
    </main>
  );
}

// Shared by "not a Member" and "Trip missing": it says nothing about the Trip, not even whether it exists.
function NoAccess({ auth, email }: { auth: Auth; email: string }) {
  const switchAccount = () => googleSignIn(auth, { selectAccount: true });
  return (
    <main className="center">
      <h1>No access to this Trip</h1>
      <p>You're signed in as {email}. If the Trip was shared with another Google account, switch to it.</p>
      <p>
        <button onClick={switchAccount}>Switch Google account</button> or go to <a href="/">Your Trips</a>
      </p>
    </main>
  );
}

function TripList({ db, email }: { db: Firestore; email: string }) {
  const [trips, setTrips] = useState<Trip[] | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [canCreate, setCanCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [copyFrom, setCopyFrom] = useState("");
  const createdId = useRef<string | null>(null);
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, "trips"), where("memberEmails", "array-contains", email)),
        (snap) => setTrips(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Trip).sort(byStartDate)),
        (e) => setError(e.message),
      ),
    [db, email],
  );
  // Listening keeps the lists of current and upcoming Trips in the offline cache, so they open with no signal. The list
  // unmounts on sign-out, which stops them.
  const preloadIds = trips?.filter((t) => preloads(t, new Date())).map((t) => t.id) ?? [];
  // A new array each render, so the effect keys on the ids it holds: listeners restart only when that set changes.
  const preloadKey = JSON.stringify(preloadIds);
  useEffect(() => {
    const stops = preloadIds.flatMap((id) =>
      ["interests", "places", "stays"].map((kind) => onSnapshot(collection(db, "trips", id, kind), () => {}, () => {})),
    );
    return () => stops.forEach((stop) => stop());
  }, [db, preloadKey]);
  // The rules let only those on the allowlist read it, so a successful read is the permission check.
  useEffect(() => {
    getDoc(doc(db, "config/tripCreators")).then(() => setCanCreate(true), () => setCanCreate(false));
  }, [db]);

  if (error) return <p role="alert">Could not load your Trips: {error}</p>;
  if (!trips) return <p>Loading…</p>;
  return (
    <>
      {canCreate && !creating && (
        <SignalButton
          className="primary"
          onClick={() => {
            createdId.current = null; // a new form creates a new Trip
            setCopyFrom("");
            setCreating(true);
          }}
        >
          New Trip
        </SignalButton>
      )}
      {creating && (
        <TripForm
          initial={{ name: "", startDate: "", endDate: "", timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }}
          submitLabel="Create Trip"
          onSubmit={async (s) => {
            // A resubmit after a failed copy retries only the copy (one batch, so all or nothing) against the Trip already made.
            const id = (createdId.current ??= await createTrip(db, email, s));
            if (copyFrom) {
              try {
                await copyInterests(db, copyFrom, id, email);
              } catch (e) {
                throw new Error(`the Trip was created, but copying Interests failed (${(e as Error).message}). Submit again to retry the copy; the name and dates stay as first submitted.`);
              }
            }
            location.assign(tripPath(id));
          }}
          onCancel={() => setCreating(false)}
        >
          {trips.length > 0 && (
            <label>
              Copy Interests from
              <select value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)}>
                <option value="">None</option>
                {trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </TripForm>
      )}
      {trips.length ? (
        <ul className="trip-cards">
          {trips.map((t) => (
            <li key={t.id}>
              <a href={tripPath(t.id)}>{t.name}</a>
              <small>
                {[dateRange(t.startDate, t.endDate), t.memberEmails.length === 1 ? "just you" : `${t.memberEmails.length} Members`].filter(Boolean).join(" · ")}
              </small>
            </li>
          ))}
        </ul>
      ) : (
        <p>No Trips yet</p>
      )}
    </>
  );
}
