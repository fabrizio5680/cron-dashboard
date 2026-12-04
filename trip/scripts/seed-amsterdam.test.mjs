// Runs under the Firestore emulator (npm run test:seed). The Google matcher and the y/n answers are stubbed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { OWNER, seed } from "./seed-amsterdam.mjs";

const db = getFirestore(initializeApp({ projectId: process.env.GCLOUD_PROJECT }), "trip-map");
const script = fileURLToPath(new URL("./seed-amsterdam.mjs", import.meta.url));

// Every query matches a fake Google place near the Dam, except Green Place's.
const search = async (query) =>
  query.startsWith("Green Place")
    ? null
    : { id: `gid-${query.split(" ")[0]}`, location: { lat: 52.37, lng: 4.89 }, name: `G ${query}`, address: "Amsterdam" };
const ask = async (question) => !question.includes("Jolly Joker"); // the owner drops Jolly Joker
const quiet = () => {};
const docs = async (path) => (await db.collection(path).get()).docs.map((d) => ({ id: d.id, ...d.data() }));

test("seeds Amsterdam with its Interests and confirmed Places, merges the allowlist, and stops on a second run", async () => {
  await db.doc("config/tripCreators").set({ emails: ["marco@example.com"] });

  await seed(db, { start: "2027-04-23", end: "2027-04-27", search, ask, log: quiet });

  const trips = await docs("trips");
  assert.equal(trips.length, 1);
  const trip = trips[0];
  assert.deepEqual(
    { name: trip.name, startDate: trip.startDate, endDate: trip.endDate, timeZone: trip.timeZone, memberEmails: trip.memberEmails, createdBy: trip.createdBy },
    { name: "Amsterdam", startDate: "2027-04-23", endDate: "2027-04-27", timeZone: "Europe/Amsterdam", memberEmails: [OWNER], createdBy: OWNER },
  );
  assert.ok(trip.createdAt.toDate() instanceof Date);
  assert.ok(!("mapCenter" in trip) && !("mapZoom" in trip));

  const interests = await docs(`trips/${trip.id}/interests`);
  assert.deepEqual(interests.map((i) => [i.name, i.color, i.pictogram, i.addedBy]).sort(), [
    ["Coffeeshop", "green", "cup", OWNER],
    ["Smoker-friendly bar", "violet", "glass", OWNER],
  ]);
  const interestOf = Object.fromEntries(interests.map((i) => [i.id, i.name]));

  const places = await docs(`trips/${trip.id}/places`);
  const names = places.map((p) => p.name).sort();
  assert.equal(places.length, 19);
  assert.ok(!names.includes("Jolly Joker") && !names.some((n) => n.startsWith("Green Place")));
  const hill = places.find((p) => p.name === "Café Hill Street Blues");
  assert.equal(hill.note, "No cannabis sales: bring your own. Reconfirm smoking.");
  assert.equal(interestOf[hill.interestId], "Smoker-friendly bar");
  const rookies = places.find((p) => p.name === "The Rookies");
  assert.deepEqual(
    { ...rookies, id: undefined, interestId: interestOf[rookies.interestId], addedAt: undefined, positionFetchedAt: undefined },
    {
      id: undefined, name: "The Rookies", note: "", interestId: "Coffeeshop", googlePlaceId: "gid-Rookies", position: { lat: 52.37, lng: 4.89 },
      rating: { score: 4.6, count: 3246, source: "Google via Wanderlog", takenOn: "2026-11" },
      positionSource: "google", positionFetchedAt: undefined, locked: true, addedBy: OWNER, addedAt: undefined,
    },
  );
  assert.ok(places.every((p) => p.rating?.score > 0));
  assert.deepEqual(places.find((p) => p.name === "1e Hulp").rating, { score: 4.1, count: 16, source: "Greenmeister", takenOn: "2026-11" });
  assert.ok(rookies.positionFetchedAt.toDate() instanceof Date && rookies.addedAt.toDate() instanceof Date);

  assert.deepEqual((await db.doc("config/tripCreators").get()).data().emails.sort(), [OWNER, "marco@example.com"].sort());

  await assert.rejects(seed(db, { start: "2027-04-23", end: "2027-04-27", search, ask, log: quiet }), /already has a Trip named Amsterdam/);
  assert.equal((await docs("trips")).length, 1);
});

test("the script refuses bad dates and a missing Places key before touching anything", () => {
  const env = { PATH: process.env.PATH, HOME: mkdtempSync(join(tmpdir(), "seed-")) }; // no maps.env, no key
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { env, encoding: "utf8" });

  const noDates = run();
  assert.notEqual(noDates.status, 0);
  assert.match(noDates.stderr, /--start YYYY-MM-DD --end YYYY-MM-DD/);

  const noKey = run("--start", "2027-04-23", "--end", "2027-04-27");
  assert.notEqual(noKey.status, 0);
  assert.match(noKey.stderr, /PLACES_SERVER_KEY/);
});
