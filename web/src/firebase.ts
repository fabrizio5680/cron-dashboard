// Shared by the blog (/) and FireCMS (/admin).
export const firebaseConfig = {
  apiKey: "AIzaSyB1vOVsEXKglQIggxMRyeU_go6T-Wq-VtE",
  authDomain: "cron-dashboard-fb5680.firebaseapp.com",
  projectId: "cron-dashboard-fb5680",
  storageBucket: "cron-dashboard-fb5680.firebasestorage.app",
  messagingSenderId: "374857071609",
  appId: "1:374857071609:web:c52a5a92f97447bd815b28",
};

// Mirrors the isOwner() check in firebase/*.rules (the real gate); config.test.ts asserts they agree.
export const OWNER_EMAIL = "fabrizio5680@gmail.com";
export function isOwner(user: { email: string | null; emailVerified: boolean } | null): boolean {
  return !!user && user.email === OWNER_EMAIL && user.emailVerified;
}

export const STATUSES = ["success", "fail", "warning"] as const;
export type Status = (typeof STATUSES)[number];

// A Registry doc at /categories/{slug}, kept current by agent/post-to-firestore.js.
export type Job = { slug: string; name: string; lastPostAt: string; lastStatus: Status; lastTitle: string };

// A doc at /categories/{job}/posts/{timestamp}, written by agent/post-to-firestore.js.
export type Post = {
  id: string;
  title: string;
  category: string;
  timestamp: string;
  status: Status;
  duration?: number;
  output?: string;
  format?: "markdown" | "text"; // missing means markdown
  logUrl?: string;
};
