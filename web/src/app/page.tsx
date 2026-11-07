"use client";
import { useEffect, useState } from "react";
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { isOwner, type Job, type Post, type Status } from "../firebase";
import { blogApp } from "../firebase-app";
import { isStale, latestPost, listJobs, recentPosts } from "../blog/data";
import { MARK_KINDS, Mark, type MarkKind } from "./marks";
import { formatClock, formatDay, formatRunTime } from "./dates";
import { JobStrip, PageNote, jobHref } from "./jobs";

// Rack order: fail, warning, Stale, then healthy (success).
const RACK_ORDER = ["fail", "warning", "stale", "success"] as const satisfies readonly MarkKind[];
const rackKind = (j: Job, now?: number) => (j.lastStatus !== "success" ? j.lastStatus : isStale(j, now) ? "stale" : "success");
const rackPosition = (j: Job) => RACK_ORDER.indexOf(rackKind(j));
const isTrouble = (j: Job, now?: number) => rackKind(j, now) !== "success";
const SEVERITY: Record<Status, number> = { success: 0, warning: 1, fail: 2 };
const DAY = 24 * 3600 * 1000;

// The last 7 local days, oldest first; today last.
function week(now: number) {
  return Array.from({ length: 7 }, (_, i) => new Date(now - (6 - i) * DAY));
}

// One mark per day: the worst Run that day, or a faint point. A Stale Job gets the dashed ring on today.
function dayMarks(job: Job, posts: Post[], days: Date[]): MarkKind[] {
  return days.map((d, i) => {
    const runs = posts.filter((p) => new Date(p.timestamp).toDateString() === d.toDateString());
    if (runs.length) return runs.reduce((w, p) => (SEVERITY[p.status] > SEVERITY[w] ? p.status : w), "success" as Status);
    return i === 6 && isStale(job) ? "stale" : "none";
  });
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [recent, setRecent] = useState<Record<string, Post[]>>({});
  const [error, setError] = useState<string>();

  useEffect(() => onAuthStateChanged(getAuth(blogApp()), setUser), []);

  useEffect(() => {
    if (!isOwner(user ?? null)) return;
    const db = getFirestore(blogApp());
    listJobs(db)
      .then((js) => {
        setJobs(js);
        // shortcut: one query per Job; fine for a handful of Jobs, batch if the Registry grows large.
        for (const j of js) recentPosts(db, j.slug).then((ps) => setRecent((r) => ({ ...r, [j.slug]: ps })), (e) => setError(String(e)));
        // Warm the offline cache with each Job's latest Post; failures only cost offline reading.
        for (const j of js) latestPost(db, j.slug).catch(() => {});
      })
      .catch((e) => setError(String(e)));
  }, [user]);

  if (user === undefined) return <PageNote className="obs-quiet">Loading…</PageNote>;

  if (!isOwner(user))
    return (
      <main className="obs obs-gate">
        <h1 className="bar-title">Hermes Dashboard</h1>
        {user && <p className="obs-note">{user.email} is not allowed. Sign in as the owner.</p>}
        <button className="obs-button" onClick={() => signInWithPopup(getAuth(blogApp()), new GoogleAuthProvider())}>Sign in with Google</button>
      </main>
    );

  const now = Date.now();
  const days = week(now);
  // Array.sort is stable, so listJobs' newest-first holds within a group.
  const sorted = jobs ? [...jobs].sort((a, b) => rackPosition(a) - rackPosition(b)) : null;
  const trouble = sorted?.filter((j) => isTrouble(j)) ?? [];
  const healthy = sorted?.filter((j) => !isTrouble(j)) ?? [];
  const row = (j: Job) => <Row key={j.slug} job={j} marks={dayMarks(j, recent[j.slug] ?? [], days)} now={now} />;

  return (
    <main className="obs">
      <header className="bar">
        <h1 className="bar-title">Hermes Dashboard<time dateTime={new Date(now).toISOString()}>{formatClock(now)}</time></h1>
        <nav className="bar-nav">
          {/* Plain <a>: /admin is a separate static page with its own Firebase init. */}
          <a href="/admin/">Admin</a>
          <button type="button" onClick={() => signOut(getAuth(blogApp()))}>Sign out</button>
        </nav>
      </header>
      {!!jobs?.length && <JobStrip jobs={jobs} />}
      <div className="chart">
        {error && <p role="alert" className="obs-alert">{error}</p>}
        {sorted === null && !error && <p className="obs-note">Loading jobs…</p>}
        {sorted?.length === 0 && <p className="obs-note">No jobs yet. A Job appears here after its first Run.</p>}
        {!!sorted?.length && (
          <>
            <div className="axis" aria-hidden="true">
              <span>Job</span>
              <span className="ticks">{days.map((d, i) => <span key={i}>{i === 6 ? "today" : formatDay(d)}</span>)}</span>
              <span className="axis-last">Latest</span>
            </div>
            {trouble.length > 0 && (
              <section aria-label="Needs attention">
                <h2 className="group">Needs attention · {trouble.length}</h2>
                <ul className="rows">{trouble.map(row)}</ul>
              </section>
            )}
            {healthy.length > 0 && (
              <section aria-label="Healthy">
                <h2 className="group">Healthy · {healthy.length}</h2>
                <ul className="rows">{healthy.map(row)}</ul>
              </section>
            )}
            <p className="legend" aria-hidden="true">
              {MARK_KINDS.map((k) => (
                <span key={k}><Mark kind={k} />{k === "none" ? "no run" : k}</span>
              ))}
            </p>
          </>
        )}
      </div>
    </main>
  );
}

function Row({ job, marks, now }: { job: Job; marks: MarkKind[]; now: number }) {
  const stale = isStale(job, now);
  const trouble = isTrouble(job, now);
  const days = Math.floor((now - Date.parse(job.lastPostAt)) / DAY);
  const note = stale ? `${job.lastStatus} · Stale, no post in ${days} days` : job.lastStatus;
  const time = <time dateTime={job.lastPostAt}>{formatRunTime(job.lastPostAt)}</time>;
  return (
    <li>
      <a href={jobHref(job.slug)} aria-label={job.name}
        className={`row ${trouble ? "row-trouble" : "row-calm"}${stale ? " is-stale" : ""}`} data-status={job.lastStatus}>
        <span className="row-name">
          <b>{job.name}</b>
          <small className={trouble ? undefined : "sr-only"}>{note}</small>
        </span>
        <span className="runs">{marks.map((k, i) => <span key={i}><Mark kind={k} /></span>)}</span>
        <span className="row-last">
          <em>{job.lastTitle}</em>
          {stale ? <s>{time}</s> : time}
        </span>
      </a>
    </li>
  );
}
