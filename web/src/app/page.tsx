"use client";
import { useEffect, useState } from "react";
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { isOwner, type Status } from "../firebase";
import { blogApp } from "../blog/app";
import { isStale, listJobs, type Job } from "../blog/data";
import { Notch, when } from "./room";

// Rack order: fail, warning, Stale, healthy. Array.sort is stable, so listJobs' newest-first holds within a group.
const rank = (j: Job) => (j.lastStatus === "fail" ? 0 : j.lastStatus === "warning" ? 1 : isStale(j) ? 2 : 3);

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

  if (user === undefined) return <main className="room room-quiet"><p className="room-note">Loading…</p></main>;

  if (!isOwner(user))
    return (
      <main className="room room-gate">
        <h1 className="masthead-title">Cron Dashboard</h1>
        {user && <p className="room-note">{user.email} is not allowed. Sign in as the owner.</p>}
        <button className="room-button" onClick={() => signInWithPopup(getAuth(blogApp()), new GoogleAuthProvider())}>Sign in with Google</button>
      </main>
    );

  const sorted = jobs ? [...jobs].sort((a, b) => rank(a) - rank(b)) : null;
  const trouble = sorted?.filter((j) => rank(j) < 3) ?? [];
  const healthy = sorted?.filter((j) => rank(j) === 3) ?? [];

  return (
    <main className="room rack">
      <header className="masthead">
        <h1 className="masthead-title">Cron Dashboard</h1>
        {/* Plain <a>: /admin is a separate static page with its own Firebase init. */}
        <a className="room-link" href="/admin/">Admin (FireCMS)</a>
        <button className="room-button quiet" onClick={() => signOut(getAuth(blogApp()))}>Sign out</button>
      </header>
      {error && <p role="alert" className="room-alert">{error}</p>}
      {sorted === null && !error && <p className="room-note">Loading jobs…</p>}
      {sorted?.length === 0 && <p className="room-note">No jobs yet. A Job appears here after its first Run.</p>}
      {trouble.length > 0 && (
        <ul className="shelf-trouble" aria-label="Needs attention">
          {trouble.map((j) => <li key={j.slug}><Spine job={j} tall /></li>)}
        </ul>
      )}
      {healthy.length > 0 && (
        <section className="shelf-healthy" aria-label="Healthy">
          <ul>{healthy.map((j) => <li key={j.slug}><Spine job={j} /></li>)}</ul>
          <p className="shelf-count">{healthy.length} healthy</p>
        </section>
      )}
    </main>
  );
}

function Spine({ job, tall }: { job: Job; tall?: boolean }) {
  const stale = isStale(job);
  const status: Status = job.lastStatus;
  return (
    <a href={`/job/?j=${encodeURIComponent(job.slug)}`} aria-label={job.name}
      className={`spine${tall ? " spine-tall" : ""}${stale ? " is-stale" : ""}`} data-status={status}>
      <Notch status={status} />
      <span className="spine-name">{job.name}</span>
      {tall && <span className="spine-title">{job.lastTitle}</span>}
      <span className="spine-meta">
        <span className="spine-status">{status}</span>
        <time dateTime={job.lastPostAt}>{when(job.lastPostAt)}</time>
        {stale && <span className="spine-stale">Stale</span>}
      </span>
      {!tall && <span className="sr-only">{job.lastTitle}</span>}
    </a>
  );
}
