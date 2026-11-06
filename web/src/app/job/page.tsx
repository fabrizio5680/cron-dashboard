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
import { Notch, when } from "../room";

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

  if (user === undefined) return <main className="room job-page"><p className="room-note">Loading…</p></main>;
  if (!owner) return <main className="room job-page"><p className="room-note">Not signed in as the owner. <Link className="room-link" href="/">Sign in on the Dashboard</Link>.</p></main>;
  if (error) return <main className="room job-page"><p role="alert" className="room-alert">{error}</p></main>;
  if (!jobs) return <main className="room job-page"><p className="room-note">Loading…</p></main>;

  const job = jobs.find((j) => j.slug === slug);
  const sidebar = posts?.slug === slug ? posts : null;
  const selected = post?.id;

  return (
    <main className="room job-page">
      <header className="job-header">
        <Link className="room-link back" href="/">Dashboard</Link>
        <nav aria-label="Jobs" className="job-menu">
          <ul>
            {jobs.map((j) => (
              <li key={j.slug}>
                <Link href={href(j.slug)} aria-current={j.slug === slug ? "page" : undefined}><Notch status={j.lastStatus} />{j.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      {!job ? (
        <p role="alert" className="room-alert desk-alone">Unknown job “{slug}”. Pick a Job above.</p>
      ) : (
        <div className={`job-layout${drawer ? " drawer-open" : ""}`}>
          <article className="job-post">
            <header className="post-masthead">
              <h1>{job.name}</h1>
              <button type="button" className="room-button quiet drawer-toggle" aria-expanded={drawer} aria-controls="back-issues" onClick={() => setDrawer(true)}>Back issues</button>
            </header>
            {post === undefined && <p className="room-note">Loading…</p>}
            {post === null && (p ? <p role="alert" className="room-alert">Post {p} not found.</p> : <p className="room-note">No posts yet.</p>)}
            {post && (
              <>
                <h2 className="post-title">{post.title}</h2>
                <p className="post-meta" data-status={post.status}>
                  <span className={`status status-${post.status}`}><Notch status={post.status} />{post.status}</span>
                  <time dateTime={post.timestamp}>{when(post.timestamp)}</time>
                  {post.duration !== undefined && <span>{post.duration}s</span>}
                </p>
                <div className="post-output">{post.format === "text" ? <pre>{post.output ?? ""}</pre> : <Output text={post.output ?? ""} />}</div>
                {post.logUrl && <p className="post-log"><button type="button" className="room-button full-log" onClick={() => openLog(post.logUrl!)}>Full log</button></p>}
              </>
            )}
          </article>
          <div className="drawer-scrim" onClick={() => setDrawer(false)} aria-hidden="true" />
          <aside id="back-issues" className="job-sidebar" aria-label="History">
            <div className="sidebar-head">
              <h2>Back issues</h2>
              <button type="button" className="room-button quiet drawer-close" onClick={() => setDrawer(false)}>Close</button>
            </div>
            <ol>
              {sidebar?.posts.map((x) => (
                <li key={x.id}>
                  <Link href={href(slug, x.id)} aria-current={x.id === selected ? "true" : undefined} className={x.id === selected ? "selected" : undefined}>
                    <Notch status={x.status} label />{" "}
                    <time dateTime={x.timestamp}>{when(x.timestamp)}</time>{" "}
                    <span>{x.title}</span>
                  </Link>
                </li>
              ))}
            </ol>
            {sidebar?.cursor && <button className="room-button quiet load-more" onClick={loadMore}>Load more</button>}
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
