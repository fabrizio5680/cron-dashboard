"use client";
import { useEffect, useState } from "react";
import { getApp, getApps, initializeApp } from "firebase/app";
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { collectionGroup, getDocs, getFirestore, orderBy, query } from "firebase/firestore";
import { firebaseConfig, isOwner } from "../cms/config";
import { maybeConnectEmulators } from "../cms/emulators";
import { groupByCategory } from "../blog/group";

type Post = {
  id: string;
  title: string;
  category: string;
  timestamp: string;
  status: "success" | "fail" | "warning";
  duration?: number;
  output?: string;
  logUrl?: string;
};

const statusColor = { success: "#15803d", fail: "#b91c1c", warning: "#b45309" };

function firebase() {
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  maybeConnectEmulators(app);
  return app;
}

export default function Blog() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => onAuthStateChanged(getAuth(firebase()), setUser), []);

  useEffect(() => {
    if (!isOwner(user ?? null)) return;
    const q = query(collectionGroup(getFirestore(firebase()), "posts"), orderBy("timestamp", "desc"));
    getDocs(q)
      .then((snap) => setPosts(snap.docs.map((d) => ({ id: d.ref.path, ...(d.data() as Omit<Post, "id">) }))))
      .catch((e) => setError(String(e)));
  }, [user]);

  if (user === undefined) return <main style={{ padding: 24 }}>Loading…</main>;

  if (!isOwner(user))
    return (
      <main style={{ padding: 24 }}>
        <h1>Cron Dashboard</h1>
        {user && <p>{user.email} is not allowed. Sign in as the owner.</p>}
        <button onClick={() => signInWithPopup(getAuth(firebase()), new GoogleAuthProvider())}>Sign in with Google</button>
      </main>
    );

  return (
    <main style={{ padding: 24, maxWidth: 900, margin: "0 auto", fontFamily: "system-ui, sans-serif" }}>
      <header style={{ display: "flex", gap: 16, alignItems: "baseline" }}>
        <h1 style={{ flex: 1 }}>Cron Dashboard</h1>
        {/* Plain <a>: /admin is a separate static page with its own Firebase init. */}
        <a href="/admin/">Admin (FireCMS)</a>
        <button onClick={() => signOut(getAuth(firebase()))}>Sign out</button>
      </header>
      {error && <p style={{ color: statusColor.fail }}>{error}</p>}
      {posts === null && !error && <p>Loading posts…</p>}
      {posts?.length === 0 && <p>No posts yet.</p>}
      {posts &&
        groupByCategory(posts).map(([category, list]) => (
          <section key={category}>
            <h2 style={{ fontSize: 22, borderBottom: "1px solid #ccc", marginTop: 32 }}>{category}</h2>
            {list.map((p) => (
              <article key={p.id} style={{ margin: "16px 0" }}>
                <h3 style={{ fontSize: 18, fontWeight: 600 }}>{p.title}</h3>
                <p style={{ fontSize: 14, color: "#555" }}>
                  <time dateTime={p.timestamp}>{new Date(p.timestamp).toLocaleString()}</time>
                  {" · "}
                  <strong style={{ color: statusColor[p.status] ?? "inherit" }}>{p.status}</strong>
                  {p.duration != null && ` · ${p.duration}s`}
                </p>
                <pre style={{ whiteSpace: "pre-wrap", background: "#f5f5f5", padding: 12, fontSize: 13 }}>{p.output}</pre>
                {p.logUrl && (
                  <a href={p.logUrl} target="_blank" rel="noreferrer">
                    Full log
                  </a>
                )}
              </article>
            ))}
          </section>
        ))}
    </main>
  );
}
