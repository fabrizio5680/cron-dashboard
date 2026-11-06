import { expect, test } from "@playwright/test";
import { initializeApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { OWNER_EMAIL } from "../src/firebase";
import { EMULATOR_PORTS } from "../src/cms/emulators";
import { getPost, latestPost, listJobs, listPosts, recentPosts } from "../src/blog/data";

// Web data module against the Firestore emulator, as the signed-in owner (rules enforced).
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const PROJECT = "cron-dashboard-fb5680";
const DOCS = `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`;

test("listJobs returns the Registry sorted by lastPostAt desc", async () => {
  expect((await fetch(DOCS, { method: "DELETE" })).ok).toBe(true);
  const app = initializeApp({ projectId: PROJECT, apiKey: "fake" }, "data-spec");
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", EMULATOR_PORTS.firestore, {
    mockUserToken: { sub: "owner", email: OWNER_EMAIL, email_verified: true } as never,
  });
  // Rules allow no client writes; seed via REST with "Bearer owner", as the agent's Admin SDK bypasses rules.
  const seed = (slug: string, iso: string) =>
    fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/categories?documentId=${slug}`, {
      method: "POST",
      headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          name: { stringValue: `Name ${slug}` },
          lastPostAt: { timestampValue: iso },
          lastStatus: { stringValue: "success" },
          lastTitle: { stringValue: `Title ${slug}` },
        },
      }),
    });
  for (const [s, iso] of [["mid", "2026-11-02T00:00:00Z"], ["new", "2026-11-03T00:00:00Z"], ["old", "2026-11-01T00:00:00Z"]])
    expect((await seed(s, iso)).ok).toBe(true);

  const jobs = await listJobs(db);
  expect(jobs.map((j) => j.slug)).toEqual(["new", "mid", "old"]);
  expect(jobs[0]).toEqual({ slug: "new", name: "Name new", lastPostAt: "2026-11-03T00:00:00.000Z", lastStatus: "success", lastTitle: "Title new" });
});

test("Posts: paged 30 newest first with a cursor; latest; by timestamp; unknown slug empty", async () => {
  expect((await fetch(DOCS, { method: "DELETE" })).ok).toBe(true);
  const app = initializeApp({ projectId: PROJECT, apiKey: "fake" }, "data-spec-posts");
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", EMULATOR_PORTS.firestore, {
    mockUserToken: { sub: "owner", email: OWNER_EMAIL, email_verified: true } as never,
  });
  // 31 Posts on 2026-10-01..31, seeded out of order.
  for (const d of Array.from({ length: 31 }, (_, i) => ((i * 7) % 31) + 1)) {
    const ts = `2026-10-${String(d).padStart(2, "0")}T09:00:00Z`;
    const res = await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/categories/job/posts?documentId=${ts}`, {
      method: "POST",
      headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          title: { stringValue: `Day ${d}` },
          category: { stringValue: "job" },
          timestamp: { stringValue: ts },
          status: { stringValue: "success" },
          output: { stringValue: `out ${d}` },
          duration: { integerValue: "5" },
        },
      }),
    });
    expect(res.ok).toBe(true);
  }

  const page1 = await listPosts(db, "job");
  expect(page1.posts).toHaveLength(30);
  expect(page1.posts[0].title).toBe("Day 31");
  expect(page1.posts[29].title).toBe("Day 2");
  expect(page1.cursor).toBe("2026-10-02T09:00:00Z");
  const page2 = await listPosts(db, "job", page1.cursor!);
  expect(page2.posts.map((p) => p.title)).toEqual(["Day 1"]);
  expect(page2.cursor).toBeNull();

  expect(await latestPost(db, "job")).toEqual({
    id: "2026-10-31T09:00:00Z", title: "Day 31", category: "job", timestamp: "2026-10-31T09:00:00Z", status: "success", output: "out 31", duration: 5,
  });
  expect((await getPost(db, "job", "2026-10-15T09:00:00Z"))?.title).toBe("Day 15");
  expect(await getPost(db, "job", "1999-01-01T00:00:00Z")).toBeNull();
  expect(await latestPost(db, "nope")).toBeNull();
  expect((await listPosts(db, "nope")).posts).toEqual([]);

  // Dashboard's 7-day row: Posts with timestamp in the 7 days before `now`, newest first.
  const week = await recentPosts(db, "job", Date.parse("2026-10-31T12:00:00Z"));
  expect(week.map((p) => p.title)).toEqual(["Day 31", "Day 30", "Day 29", "Day 28", "Day 27", "Day 26", "Day 25"]);
  expect(await recentPosts(db, "nope")).toEqual([]);
});
