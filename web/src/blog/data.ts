// The one data seam the UI uses. Reads only; the agent writes.
import { collection, getDocs, orderBy, query, type Firestore, type Timestamp } from "firebase/firestore";
import type { Status } from "../firebase";

// A Registry doc at /categories/{slug}, kept current by agent/post-to-firestore.js.
export type Job = { slug: string; name: string; lastPostAt: string; lastStatus: Status; lastTitle: string };

export async function listJobs(db: Firestore): Promise<Job[]> {
  const snap = await getDocs(query(collection(db, "categories"), orderBy("lastPostAt", "desc")));
  return snap.docs.map((d) => {
    const { name, lastPostAt, lastStatus, lastTitle } = d.data();
    return { slug: d.id, name, lastPostAt: (lastPostAt as Timestamp).toDate().toISOString(), lastStatus, lastTitle };
  });
}

export const STALE_MS = 7 * 24 * 3600 * 1000;
export const isStale = (job: Job, now = Date.now()) => now - Date.parse(job.lastPostAt) >= STALE_MS;
