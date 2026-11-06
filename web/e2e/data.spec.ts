import { expect, test } from "@playwright/test";
import { initializeApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { OWNER_EMAIL } from "../src/firebase";
import { PROJECT, seedJob, seedPost, wipe } from "./seed";
import { EMULATOR_PORTS } from "../src/firebase-app";
import { getPost, latestPost, listJobs, listPosts, recentPosts } from "../src/blog/data";

// Web data module against the Firestore emulator, as the signed-in owner (rules enforced).
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

test("listJobs returns the Registry sorted by lastPostAt desc", async () => {
  await wipe();
  const app = initializeApp({ projectId: PROJECT, apiKey: "fake" }, "data-spec");
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", EMULATOR_PORTS.firestore, {
    mockUserToken: { sub: "owner", email: OWNER_EMAIL, email_verified: true } as never,
  });
  // Rules allow no client writes; seeding goes through the emulator REST API.
  for (const [s, iso] of [["mid", "2026-11-02T00:00:00Z"], ["new", "2026-11-03T00:00:00Z"], ["old", "2026-11-01T00:00:00Z"]])
    await seedJob(s, `Name ${s}`, iso);

  const jobs = await listJobs(db);
  expect(jobs.map((j) => j.slug)).toEqual(["new", "mid", "old"]);
  expect(jobs[0]).toEqual({ slug: "new", name: "Name new", lastPostAt: "2026-11-03T00:00:00.000Z", lastStatus: "success", lastTitle: "latest of Name new" });
});

test("Posts: paged 30 newest first with a cursor; latest; by timestamp; unknown slug empty", async () => {
  await wipe();
  const app = initializeApp({ projectId: PROJECT, apiKey: "fake" }, "data-spec-posts");
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", EMULATOR_PORTS.firestore, {
    mockUserToken: { sub: "owner", email: OWNER_EMAIL, email_verified: true } as never,
  });
  // 31 Posts on 2026-10-01..31, seeded out of order.
  for (const d of Array.from({ length: 31 }, (_, i) => ((i * 7) % 31) + 1)) {
    await seedPost("job", `2026-10-${String(d).padStart(2, "0")}T09:00:00Z`, `Day ${d}`);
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
    id: "2026-10-31T09:00:00Z", title: "Day 31", category: "job", timestamp: "2026-10-31T09:00:00Z", status: "success", output: "output of Day 31", duration: 3,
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
