"use client";
import { useEffect, useState } from "react";
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { isOwner, type Post, type Status } from "../firebase";
import { blogApp } from "../blog/app";
import { isStale, listJobs, recentPosts, type Job } from "../blog/data";
import { Mark, when, type MarkKind } from "./marks";

// Order: fail, warning, Stale, healthy. Array.sort is stable, so listJobs' newest-first holds within a group.
const rank = (j: Job) => (j.lastStatus === "fail" ? 0 : j.lastStatus === "warning" ? 1 : isStale(j) ? 2 : 3);
const SEVERITY: Record<Status, number> = { success: 0, warning: 1, fail: 2 };
const DAY = 24 * 3600 * 1000;
const dayFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit" });
const nowFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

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
      })
      .catch((e) => setError(String(e)));
  }, [user]);

  if (user === undefined) return <main className="obs obs-quiet"><p className="obs-note">Loading…</p></main>;

  if (!isOwner(user))
    return (
      <main className="obs obs-gate">
        <h1 className="bar-title">Cron Dashboard</h1>
        {user && <p className="obs-note">{user.email} is not allowed. Sign in as the owner.</p>}
        <button className="obs-button" onClick={() => signInWithPopup(getAuth(blogApp()), new GoogleAuthProvider())}>Sign in with Google</button>
      </main>
    );

  const now = Date.now();
  const days = week(now);
  const sorted = jobs ? [...jobs].sort((a, b) => rank(a) - rank(b)) : null;
  const trouble = sorted?.filter((j) => rank(j) < 3) ?? [];
  const healthy = sorted?.filter((j) => rank(j) === 3) ?? [];
  const row = (j: Job) => <Row key={j.slug} job={j} marks={dayMarks(j, recent[j.slug] ?? [], days)} now={now} />;

  return (
    <main className="obs">
      <header className="bar">
        <h1 className="bar-title">Cron Dashboard<time dateTime={new Date(now).toISOString()}>{nowFmt.format(now).replace(",", "").replace(",", " ·")}</time></h1>
        <nav className="bar-nav">
          {/* Plain <a>: /admin is a separate static page with its own Firebase init. */}
          <a href="/admin/">Admin</a>
          <button type="button" onClick={() => signOut(getAuth(blogApp()))}>Sign out</button>
        </nav>
      </header>
      <div className="chart">
        {error && <p role="alert" className="obs-alert">{error}</p>}
        {sorted === null && !error && <p className="obs-note">Loading jobs…</p>}
        {sorted?.length === 0 && <p className="obs-note">No jobs yet. A Job appears here after its first Run.</p>}
        {!!sorted?.length && (
          <>
            <div className="axis" aria-hidden="true">
              <span>Job</span>
              <span className="ticks">{days.map((d, i) => <span key={i}>{i === 6 ? "today" : dayFmt.format(d)}</span>)}</span>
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
              {(["fail", "warning", "success", "stale", "none"] as const).map((k) => (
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
  const trouble = rank(job) < 3;
  const days = Math.floor((now - Date.parse(job.lastPostAt)) / DAY);
  const note = stale ? `${job.lastStatus} · Stale, no post in ${days} days` : job.lastStatus;
  const time = <time dateTime={job.lastPostAt}>{when(job.lastPostAt)}</time>;
  return (
    <li>
      <a href={`/job/?j=${encodeURIComponent(job.slug)}`} aria-label={job.name}
        className={`row ${trouble ? "row-trouble" : "row-calm"}${stale ? " is-stale" : ""}`} data-status={job.lastStatus}>
        <span className="row-name">
          <b>{job.name}</b>
          <small className={trouble ? undefined : "sr-only"}>{note}</small>
        </span>
        <span className="runs">{marks.map((k, i) => <span key={i}><Mark kind={k} /></span>)}</span>
        <span className="row-last">
          <em className={trouble ? undefined : "sr-only"}>{job.lastTitle}</em>
          {stale ? <s>{time}</s> : time}
        </span>
      </a>
    </li>
  );
}
