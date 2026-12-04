// Runs under the Firestore emulator (npm run test:seed), in its own project so the other script tests' data stays apart.
import { test } from "node:test";
import assert from "node:assert/strict";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { apply, OLD_COLOURS, plan } from "./migrate-interest-colours.mjs";
import { OWNER } from "./seed-amsterdam.mjs";

const db = getFirestore(initializeApp({ projectId: "demo-migrate-colours" }, "migrate"), "trip-map");
const interest = (name, color, extra = {}) => ({ name, color, addedBy: OWNER, addedAt: Timestamp.fromMillis(0), ...extra });
const read = async (ref) => (await ref.get()).data();

test("turns every old hex into its name, gives the owner's Amsterdam its Pictograms, and leaves edit stamps alone", async () => {
  const edited = { editedBy: "marco@example.com", editedAt: Timestamp.fromMillis(1000) };
  const mine = db.collection("trips").doc("ams");
  await mine.set({ name: "Amsterdam", createdBy: OWNER, memberEmails: [OWNER] });
  await mine.collection("interests").doc("coffee").set(interest("Coffeeshop", "#188038", edited));
  await mine.collection("interests").doc("bar").set(interest("Smoker-friendly bar", "#8430ce"));
  await mine.collection("interests").doc("odd").set(interest("Odd", "#123456"));
  // Another Trip: every old colour converts, and its Coffeeshop gets no Pictogram.
  const theirs = db.collection("trips").doc("other");
  await theirs.set({ name: "Amsterdam", createdBy: "marco@example.com", memberEmails: ["marco@example.com"] });
  const hexes = Object.keys(OLD_COLOURS);
  for (const [n, hex] of hexes.entries()) await theirs.collection("interests").doc(`i${n}`).set(interest(n ? `X${n}` : "Coffeeshop", hex));

  const todo = await plan(db);
  assert.deepEqual(todo.unknown, ["trips/ams/interests/odd (#123456)"]);
  await apply(db, todo.changes);

  assert.deepEqual(await read(mine.collection("interests").doc("coffee")), interest("Coffeeshop", "green", { ...edited, pictogram: "cup" }));
  assert.deepEqual(await read(mine.collection("interests").doc("bar")), interest("Smoker-friendly bar", "violet", { pictogram: "glass" }));
  assert.deepEqual(await read(mine.collection("interests").doc("odd")), interest("Odd", "#123456"));
  for (const [n, hex] of hexes.entries())
    assert.deepEqual(await read(theirs.collection("interests").doc(`i${n}`)), interest(n ? `X${n}` : "Coffeeshop", OLD_COLOURS[hex]));

  // A second run finds nothing left to change.
  assert.equal((await plan(db)).changes.length, 0);
});
