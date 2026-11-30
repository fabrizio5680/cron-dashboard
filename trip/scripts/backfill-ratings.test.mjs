// Runs under the Firestore emulator (npm run test:seed), in its own project so the seed test's data stays apart.
import { test } from "node:test";
import assert from "node:assert/strict";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { backfill } from "./backfill-ratings.mjs";
import { OWNER } from "./seed-amsterdam.mjs";

const db = getFirestore(initializeApp({ projectId: "demo-backfill-ratings" }, "backfill"), "trip-map");
const quiet = () => {};

test("sets each matched Place's Rating, changes nothing else, and reports the names it couldn't match", async () => {
  const edited = { editedBy: "marco@example.com", editedAt: Timestamp.fromMillis(1000) };
  const place = (name, extra = {}) => ({ name, note: "n", interestId: "i1", positionSource: "member", addedBy: OWNER, addedAt: Timestamp.fromMillis(0), ...extra });
  const mine = db.collection("trips").doc("ams");
  await mine.set({ name: "Amsterdam", createdBy: OWNER, memberEmails: [OWNER] });
  await mine.collection("places").doc("rookies").set(place("The Rookies", edited));
  await mine.collection("places").doc("jolly").set(place("Jolly Joker"));
  await mine.collection("places").doc("mine").set(place("Rookies upstairs"));
  // Another Member's Amsterdam is left alone.
  const theirs = db.collection("trips").doc("other");
  await theirs.set({ name: "Amsterdam", createdBy: "marco@example.com", memberEmails: ["marco@example.com"] });
  await theirs.collection("places").doc("rookies").set(place("The Rookies"));

  const unmatched = await backfill(db, { log: quiet });

  const read = async (ref) => (await ref.get()).data();
  assert.deepEqual(await read(mine.collection("places").doc("rookies")), {
    ...place("The Rookies", edited), rating: { score: 4.6, count: 3246, source: "Google via Wanderlog", takenOn: "2026-11" },
  });
  assert.deepEqual((await read(mine.collection("places").doc("jolly"))).rating, { score: 4.4, count: 1831, source: "Google via Verdex", takenOn: "2026-09" });
  assert.deepEqual(await read(mine.collection("places").doc("mine")), place("Rookies upstairs"));
  assert.deepEqual(await read(theirs.collection("places").doc("rookies")), place("The Rookies"));
  // Catalogue names with no Place, and Places with no catalogue entry.
  assert.ok(unmatched.includes("Siberië") && unmatched.includes("Rookies upstairs"));
  assert.ok(!unmatched.includes("The Rookies") && !unmatched.includes("Jolly Joker"));
});

test("stops when the owner has no Trip named Amsterdam", async () => {
  await db.collection("trips").doc("ams").delete();
  await assert.rejects(backfill(db, { log: quiet }), /no Trip named Amsterdam/);
});
