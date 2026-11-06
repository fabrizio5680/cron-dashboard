import { expect, test } from "@playwright/test";
import { initializeApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { OWNER_EMAIL } from "../src/firebase";
import { EMULATOR_PORTS } from "../src/cms/emulators";
import { listJobs } from "../src/blog/data";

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
