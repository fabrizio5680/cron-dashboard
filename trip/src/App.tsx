import { useEffect, useState } from "react";
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type Auth, type User } from "firebase/auth";
import { collection, doc, getDoc, onSnapshot, query, where, type Firestore } from "firebase/firestore";
import { copyInterests } from "./children";
import { TripForm } from "./TripForm";
import { TripView } from "./TripView";
import { byStartDate, createTrip, type Trip } from "./trips";

// The only routes: "/" (Trip list) and "/trips/<id>" (Trip view or no-access). Links are full page loads.
const tripPath = (id: string) => `/trips/${id}`;

export function App({ auth, db }: { auth: Auth; db: Firestore }) {
  // undefined: Auth has not answered yet.
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => onAuthStateChanged(auth, setUser), [auth]);

  if (user === undefined) return null;
  // Signed out: sign in first; the URL is kept, so a Trip link lands on the Trip afterwards.
  if (!user?.email)
    return (
      <main className="center">
        <h1>Trip map</h1>
        <button onClick={() => signInWithPopup(auth, new GoogleAuthProvider())}>Sign in with Google</button>
      </main>
    );
  const email = user.email.toLowerCase();
  const tripId = location.pathname.match(/^\/trips\/([^/]+)$/)?.[1];
  const out = () => signOut(auth);
  if (tripId)
    return <TripView key={email} db={db} id={tripId} email={email} onSignOut={out} noAccess={<NoAccess auth={auth} email={email} />} />;
  return (
    <main className="center">
      <header>
        <span>{email}</span> <button onClick={out}>Sign out</button>
      </header>
      <TripList db={db} email={email} />
    </main>
  );
}

// Shared by "not a Member" and "Trip missing": it says nothing about the Trip, not even whether it exists.
function NoAccess({ auth, email }: { auth: Auth; email: string }) {
  const switchAccount = () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    return signInWithPopup(auth, provider);
  };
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
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, "trips"), where("memberEmails", "array-contains", email)),
        (snap) => setTrips(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Trip).sort(byStartDate)),
        (e) => setError(e.message),
      ),
    [db, email],
  );
  // The rules let only those on the allowlist read it, so a successful read is the permission check.
  useEffect(() => {
    getDoc(doc(db, "config/tripCreators")).then(() => setCanCreate(true), () => setCanCreate(false));
  }, [db]);

  if (error) return <p role="alert">Could not load your Trips: {error}</p>;
  if (!trips) return <p>Loading…</p>;
  return (
    <>
      {canCreate && !creating && <button onClick={() => setCreating(true)}>New Trip</button>}
      {creating && (
        <TripForm
          initial={{ name: "", startDate: "", endDate: "", timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }}
          submitLabel="Create Trip"
          onSubmit={async (s) => {
            const id = await createTrip(db, email, s);
            if (copyFrom) await copyInterests(db, copyFrom, id, email);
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
        <ul>
          {trips.map((t) => (
            <li key={t.id}>
              <a href={tripPath(t.id)}>{t.name}</a>
            </li>
          ))}
        </ul>
      ) : (
        <p>No Trips yet</p>
      )}
    </>
  );
}
