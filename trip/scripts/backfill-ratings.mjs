#!/usr/bin/env node
// One-off: set each Place's Rating on the owner's Trip named Amsterdam, from the seed's catalogue, matched by typed name.
//   node trip/scripts/backfill-ratings.mjs [--prod]
// A data import: only `rating` is written, with no editedBy or editedAt. Emulator (127.0.0.1:8188) by default.
// --prod writes as the owner through application-default credentials, never the Hermes service account.
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { DATABASE, OWNER, PROJECT, RATINGS } from "./seed-amsterdam.mjs";

// Returns the names it couldn't match: catalogue names with no Place, and Places with no catalogue Rating.
export async function backfill(db, { log = console.log } = {}) {
  const mine = await db.collection("trips").where("createdBy", "==", OWNER).where("name", "==", "Amsterdam").limit(1).get();
  if (mine.empty) throw new Error(`${OWNER} has no Trip named Amsterdam; nothing written`);
  const trip = mine.docs[0].ref;
  const places = (await trip.collection("places").get()).docs;

  const batch = db.batch();
  const matched = new Set();
  for (const p of places) {
    const rating = RATINGS[p.get("name")];
    if (!rating) continue;
    batch.update(p.ref, { rating });
    matched.add(p.get("name"));
  }
  await batch.commit();
  const unmatched = [
    ...Object.keys(RATINGS).filter((name) => !matched.has(name)),
    ...places.map((p) => p.get("name")).filter((name) => !RATINGS[name]),
  ];
  log(`Set ${matched.size} Ratings on ${trip.path}.`);
  if (unmatched.length) log(`Not matched: ${unmatched.join(", ")}`);
  return unmatched;
}

async function main(argv) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  // Read answers through the line iterator, which buffers piped input that arrives before its question.
  const lines = rl[Symbol.asyncIterator]();
  const answer = async (q) => {
    process.stdout.write(q);
    return ((await lines.next()).value ?? "").trim().toLowerCase();
  };
  try {
    let app;
    if (argv.includes("--prod")) {
      if (process.env.GOOGLE_APPLICATION_CREDENTIALS)
        throw new Error("GOOGLE_APPLICATION_CREDENTIALS is set: unset it and use `gcloud auth application-default login` as the owner");
      delete process.env.FIRESTORE_EMULATOR_HOST;
      const yes = (await answer(`Write Ratings to PRODUCTION project ${PROJECT}, database ${DATABASE}? (y/n) `)) === "y";
      if (!yes) throw new Error("cancelled; nothing written");
      app = initializeApp({ credential: applicationDefault(), projectId: PROJECT });
    } else {
      process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8188";
      app = initializeApp({ projectId: process.env.GCLOUD_PROJECT ?? PROJECT });
      console.log(`Emulator ${process.env.FIRESTORE_EMULATOR_HOST}, database ${DATABASE}`);
    }
    await backfill(getFirestore(app, DATABASE));
  } finally {
    rl.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  main(process.argv.slice(2)).then(
    () => process.exit(0),
    (e) => {
      console.error(e.message);
      process.exit(1);
    },
  );
