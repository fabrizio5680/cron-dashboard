"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { getAuth, onAuthStateChanged, type User } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getDownloadURL, getStorage, ref } from "firebase/storage";
import { isOwner, type Post } from "../../firebase";
import { blogApp } from "../../blog/app";
import { getPost, latestPost, listJobs, listPosts, type Job } from "../../blog/data";
import { Mark, when } from "../marks";

const db = () => getFirestore(blogApp());
const href = (slug: string, p?: string) => `/job/?j=${encodeURIComponent(slug)}${p ? `&p=${encodeURIComponent(p)}` : ""}`;

// Raw HTML is not rendered (no rehype-raw); external links open in a new tab.
function Output({ text }: { text: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]}
      components={{ a: ({ node: _, ...a }) => /^https?:/.test(a.href ?? "") ? <a {...a} target="_blank" rel="noopener noreferrer" /> : <a {...a} /> }}>
      {text}
    </ReactMarkdown>
  );
}

// logUrl is a gs:// URL; resolve on click so the download token is fetched only when needed.
// Open the tab synchronously so popup blockers allow it, then point it at the resolved URL.
async function openLog(logUrl: string) {
  const tab = window.open("", "_blank");
  if (tab) tab.opener = null;
  try {
    const url = await getDownloadURL(ref(getStorage(blogApp()), logUrl));
    if (tab) tab.location.href = url; else window.location.href = url;
  } catch (e) {
    tab?.close();
    alert(`Could not open the full log: ${(e as Error).message}`);
  }
}

function JobPage() {
  const params = useSearchParams();
  const slug = params.get("j") ?? "";
  const p = params.get("p") ?? undefined;
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [posts, setPosts] = useState<{ slug: string; posts: Post[]; cursor: string | null } | null>(null);
  const [post, setPost] = useState<Post | null | undefined>(undefined);
  const [error, setError] = useState<string>();
  const [drawer, setDrawer] = useState(false);
  const owner = isOwner(user ?? null);

  useEffect(() => onAuthStateChanged(getAuth(blogApp()), setUser), []);
  useEffect(() => {
    if (owner) listJobs(db()).then(setJobs, (e) => setError(String(e)));
  }, [owner]);
  useEffect(() => {
    if (!owner) return;
    listPosts(db(), slug).then((r) => setPosts({ slug, ...r }), (e) => setError(String(e)));
  }, [owner, slug]);
  useEffect(() => {
    if (!owner) return;
    setPost(undefined);
    setDrawer(false);
    (p ? getPost(db(), slug, p) : latestPost(db(), slug)).then(setPost, (e) => setError(String(e)));
  }, [owner, slug, p]);

  const loadMore = () =>
    posts?.cursor && listPosts(db(), slug, posts.cursor).then((r) => setPosts({ slug, posts: [...posts.posts, ...r.posts], cursor: r.cursor }), (e) => setError(String(e)));

  if (user === undefined) return <main className="obs job-page"><p className="obs-note">Loading…</p></main>;
  if (!owner) return <main className="obs job-page"><p className="obs-note">Not signed in as the owner. <Link href="/">Sign in on the Dashboard</Link>.</p></main>;
  if (error) return <main className="obs job-page"><p role="alert" className="obs-alert">{error}</p></main>;
  if (!jobs) return <main className="obs job-page"><p className="obs-note">Loading…</p></main>;

  const job = jobs.find((j) => j.slug === slug);
  const sidebar = posts?.slug === slug ? posts : null;
  const selected = post?.id;

  return (
    <main className="obs job-page">
      <header className="bar">
        <h1 className="bar-title">Cron Dashboard</h1>
        <nav className="bar-nav">
          <Link href="/">Dashboard</Link>
          <a href="/admin/">Admin</a>
        </nav>
      </header>
      <nav aria-label="Jobs" className="strip">
        <ul>
          {jobs.map((j) => (
            <li key={j.slug}>
              <Link href={href(j.slug)} aria-current={j.slug === slug ? "page" : undefined}><Mark kind={j.lastStatus} />{j.name}</Link>
            </li>
          ))}
        </ul>
      </nav>
      {!job ? (
        <p role="alert" className="obs-alert desk-alone">Unknown job “{slug}”. Pick a Job above.</p>
      ) : (
        <div className={`desk${drawer ? " drawer-open" : ""}`}>
          <article className="open">
            <div className="head">
              {post && (
                <>
                  <span className="head-status"><Mark kind={post.status} />{post.status}</span>
                  <time dateTime={post.timestamp}>{when(post.timestamp)}</time>
                  {post.duration !== undefined && <span>{post.duration} s</span>}
                </>
              )}
              {!post && <span className="head-job">{job.name}</span>}
              <button type="button" className="drawer-toggle" aria-expanded={drawer} aria-controls="log" onClick={() => setDrawer(true)}>Log</button>
            </div>
            {post === undefined && <p className="obs-note">Loading…</p>}
            {post === null && (p ? <p role="alert" className="obs-alert">Post {p} not found.</p> : <p className="obs-note">No posts yet.</p>)}
            {post && (
              <div className="report">
                <h1 className="report-title">{post.title}</h1>
                {post.format === "text" ? <pre>{post.output ?? ""}</pre> : <Output text={post.output ?? ""} />}
                {post.logUrl && <p className="report-log"><button type="button" className="obs-button" onClick={() => openLog(post.logUrl!)}>Full log</button></p>}
              </div>
            )}
          </article>
          <div className="drawer-scrim" onClick={() => setDrawer(false)} aria-hidden="true" />
          <aside id="log" className="log" aria-label="History">
            <div className="log-head">
              <h2>Log · {job.name}</h2>
              <button type="button" className="drawer-close" onClick={() => setDrawer(false)}>Close</button>
            </div>
            <ol>
              {sidebar?.posts.map((x) => (
                <li key={x.id}>
                  <Link href={href(slug, x.id)} aria-current={x.id === selected ? "true" : undefined} className="entry">
                    <span className="entry-mark"><Mark kind={x.status} label /></span>{" "}
                    <time dateTime={x.timestamp}>{when(x.timestamp)}</time>{" "}
                    <span className="entry-title">{x.title}</span>
                  </Link>
                </li>
              ))}
            </ol>
            {sidebar?.cursor && <button className="more" onClick={loadMore}>Load more</button>}
          </aside>
        </div>
      )}
    </main>
  );
}

// useSearchParams needs a Suspense boundary in a static export.
export default function Page() {
  return <Suspense><JobPage /></Suspense>;
}
