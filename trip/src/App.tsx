import { useEffect, useState } from "react";
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type Auth, type User } from "firebase/auth";
import { collection, onSnapshot, query, where, type Firestore } from "firebase/firestore";

type Trip = { id: string; name: string };

export function App({ auth, db }: { auth: Auth; db: Firestore }) {
  // undefined: Auth has not answered yet.
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => onAuthStateChanged(auth, setUser), [auth]);

  if (user === undefined) return null;
  if (!user?.email)
    return (
      <main className="center">
        <h1>Trip map</h1>
        <button onClick={() => signInWithPopup(auth, new GoogleAuthProvider())}>Sign in with Google</button>
      </main>
    );
  return (
    <main className="center">
      <header>
        <span>{user.email}</span> <button onClick={() => signOut(auth)}>Sign out</button>
      </header>
      <TripList db={db} email={user.email.toLowerCase()} />
    </main>
  );
}

function TripList({ db, email }: { db: Firestore; email: string }) {
  const [trips, setTrips] = useState<Trip[] | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, "trips"), where("memberEmails", "array-contains", email)),
        (snap) => setTrips(snap.docs.map((d) => ({ id: d.id, name: d.get("name") }))),
        (e) => setError(e.message),
      ),
    [db, email],
  );

  if (error) return <p role="alert">Could not load your Trips: {error}</p>;
  if (!trips) return <p>Loading…</p>;
  if (!trips.length) return <p>No Trips yet</p>;
  return (
    <ul>
      {trips.map((t) => (
        <li key={t.id}>{t.name}</li>
      ))}
    </ul>
  );
}
