// The one data seam the UI uses. Reads only; the agent writes.
import {
  collection, doc, getDoc, getDocs, limit, orderBy, query, startAfter, where,
  type DocumentSnapshot, type Firestore, type Timestamp,
} from "firebase/firestore";
import type { Post, Status } from "../firebase";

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

export const PAGE_SIZE = 30;
const postsOf = (db: Firestore, slug: string) => collection(db, "categories", slug, "posts");
const toPost = (d: DocumentSnapshot) => ({ id: d.id, ...d.data() }) as Post;

// A page of a Job's Posts, newest first. cursor = the page's last timestamp, null when nothing follows.
export async function listPosts(db: Firestore, slug: string, after?: string): Promise<{ posts: Post[]; cursor: string | null }> {
  const q = query(postsOf(db, slug), orderBy("timestamp", "desc"), ...(after ? [startAfter(after)] : []), limit(PAGE_SIZE + 1));
  const docs = (await getDocs(q)).docs;
  const posts = docs.slice(0, PAGE_SIZE).map(toPost);
  return { posts, cursor: docs.length > PAGE_SIZE ? posts[PAGE_SIZE - 1].timestamp : null };
}

export async function latestPost(db: Firestore, slug: string): Promise<Post | null> {
  const snap = await getDocs(query(postsOf(db, slug), orderBy("timestamp", "desc"), limit(1)));
  return snap.empty ? null : toPost(snap.docs[0]);
}

export async function getPost(db: Firestore, slug: string, timestamp: string): Promise<Post | null> {
  const snap = await getDoc(doc(postsOf(db, slug), timestamp));
  return snap.exists() ? toPost(snap) : null;
}

// A Job's Posts from the 7 days before `now`, newest first: the Dashboard's 7-day row. Timestamps are ISO strings, so string order is time order.
export async function recentPosts(db: Firestore, slug: string, now = Date.now()): Promise<Post[]> {
  const since = new Date(now - STALE_MS).toISOString();
  return (await getDocs(query(postsOf(db, slug), where("timestamp", ">=", since), orderBy("timestamp", "desc")))).docs.map(toPost);
}
