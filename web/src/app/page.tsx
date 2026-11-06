"use client";
import { useEffect, useState } from "react";
import { getApp, getApps, initializeApp } from "firebase/app";
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { firebaseConfig, isOwner, type Status } from "../firebase";
import { maybeConnectEmulators } from "../cms/emulators";
import { isStale, listJobs, type Job } from "../blog/data";

const statusColor: Record<Status, string> = { success: "#15803d", fail: "#b91c1c", warning: "#b45309" };

function blogApp() {
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  maybeConnectEmulators(app);
  return app;
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => onAuthStateChanged(getAuth(blogApp()), setUser), []);

  useEffect(() => {
    if (!isOwner(user ?? null)) return;
    listJobs(getFirestore(blogApp()))
      .then(setJobs)
      .catch((e) => setError(String(e)));
  }, [user]);

  if (user === undefined) return <main style={{ padding: 24 }}>Loading…</main>;

  if (!isOwner(user))
    return (
      <main style={{ padding: 24 }}>
        <h1>Cron Dashboard</h1>
        {user && <p>{user.email} is not allowed. Sign in as the owner.</p>}
        <button onClick={() => signInWithPopup(getAuth(blogApp()), new GoogleAuthProvider())}>Sign in with Google</button>
      </main>
    );

  return (
    <main style={{ padding: 24, maxWidth: 900, margin: "0 auto", fontFamily: "system-ui, sans-serif" }}>
      <header style={{ display: "flex", gap: 16, alignItems: "baseline" }}>
        <h1 style={{ flex: 1 }}>Cron Dashboard</h1>
        {/* Plain <a>: /admin is a separate static page with its own Firebase init. */}
        <a href="/admin/">Admin (FireCMS)</a>
        <button onClick={() => signOut(getAuth(blogApp()))}>Sign out</button>
      </header>
      {error && <p style={{ color: statusColor.fail }}>{error}</p>}
      {jobs === null && !error && <p>Loading jobs…</p>}
      {jobs?.length === 0 && <p>No jobs yet.</p>}
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
        {jobs?.map((j) => (
          <a key={j.slug} href={`/job/?j=${encodeURIComponent(j.slug)}`} aria-label={j.name}
            style={{ display: "block", padding: 16, border: "1px solid #ccc", borderLeft: `6px solid ${statusColor[j.lastStatus] ?? "#999"}`, color: "inherit", textDecoration: "none" }}>
            <h2 style={{ fontSize: 18, margin: 0 }}>{j.name}</h2>
            <p style={{ fontSize: 14, color: "#555" }}>
              <strong style={{ color: statusColor[j.lastStatus] ?? "inherit" }}>{j.lastStatus}</strong>
              {" · "}
              <time dateTime={j.lastPostAt}>{new Date(j.lastPostAt).toLocaleString()}</time>
              {isStale(j) && <strong style={{ color: statusColor.warning }}> · Stale</strong>}
            </p>
            <p style={{ margin: 0 }}>{j.lastTitle}</p>
          </a>
        ))}
      </div>
    </main>
  );
}
