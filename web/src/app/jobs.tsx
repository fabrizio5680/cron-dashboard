import Link from "next/link";
import type { Job } from "../firebase";
import { Mark } from "./marks";

// The Job page URL; postId selects one Post, else the latest.
export const jobHref = (slug: string, postId?: string) => `/job/?j=${encodeURIComponent(slug)}${postId ? `&p=${encodeURIComponent(postId)}` : ""}`;

// The Job menu on every page; `current` is the open Job, if any.
export function JobStrip({ jobs, current }: { jobs: Job[]; current?: string }) {
  return (
    <nav aria-label="Jobs" className="strip">
      <ul>
        {jobs.map((j) => (
          <li key={j.slug}>
            <Link href={jobHref(j.slug)} aria-current={j.slug === current ? "page" : undefined}><Mark kind={j.lastStatus} />{j.name}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// A whole page holding one line: loading, gate, or error.
export function PageNote({ className, alert, children }: { className: string; alert?: boolean; children: React.ReactNode }) {
  return <main className={`obs ${className}`}><p role={alert ? "alert" : undefined} className={alert ? "obs-alert" : "obs-note"}>{children}</p></main>;
}
