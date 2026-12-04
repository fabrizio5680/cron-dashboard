#!/usr/bin/env node
// One-off: every Interest on every Trip stores a colour name in place of its old hex value (docs/adr/0003), and the
// owner's Amsterdam Interests get their Pictograms.
//   node trip/scripts/migrate-interest-colours.mjs [--prod]
// A format change, not a Member edit: only `color` and `pictogram` are written, with no editedBy or editedAt.
// An Interest already holding a name is skipped, so running it twice changes nothing.
// Emulator (127.0.0.1:8188) by default. --prod writes as the owner through application-default credentials, never
// the Hermes service account, after printing every change and asking y/n.
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { PALETTE } from "../src/interests/colour.ts";
import { DATABASE, INTEREST_LOOKS, OWNER, PROJECT } from "./seed-amsterdam.mjs";

// The old palette by nearest hue; brown and indigo had no near match and take what was left.
export const OLD_COLOURS = {
  "#188038": "green", "#8430ce": "violet", "#1967d2": "sky", "#c26401": "orange",
  "#007b83": "teal", "#b80672": "coral", "#795548": "yellow", "#3949ab": "lime",
};

// Every change to make, without writing: [{ ref, update }], plus the Interests whose colour it doesn't know.
export async function plan(db) {
  const mine = await db.collection("trips").where("createdBy", "==", OWNER).where("name", "==", "Amsterdam").limit(1).get();
  const amsterdam = mine.empty ? null : mine.docs[0].ref.path;
  const changes = [];
  const unknown = [];
  for (const d of (await db.collectionGroup("interests").get()).docs) {
    const color = d.get("color");
    if (PALETTE.includes(color)) continue;
    if (!OLD_COLOURS[color]) {
      unknown.push(`${d.ref.path} (${color})`);
      continue;
    }
    const update = { color: OLD_COLOURS[color] };
    const look = d.ref.parent.parent.path === amsterdam && INTEREST_LOOKS[d.get("name")];
    if (look && !d.get("pictogram")) update.pictogram = look.pictogram;
    changes.push({ ref: d.ref, name: d.get("name"), from: color, update });
  }
  return { changes, unknown };
}

export async function apply(db, changes) {
  // A batch holds 500 writes; a few Trips hold far fewer Interests, but split anyway.
  for (let n = 0; n < changes.length; n += 500) {
    const batch = db.batch();
    for (const { ref, update } of changes.slice(n, n + 500)) batch.update(ref, update);
    await batch.commit();
  }
}

export function report({ changes, unknown }, log = console.log) {
  for (const c of changes) log(`${c.ref.path} ${c.name}: ${c.from} -> ${c.update.color}${c.update.pictogram ? `, pictogram ${c.update.pictogram}` : ""}`);
  log(`${changes.length} Interests to change.`);
  if (unknown.length) log(`Unknown colour, left alone: ${unknown.join(", ")}`);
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
    const prod = argv.includes("--prod");
    let app;
    if (prod) {
      if (process.env.GOOGLE_APPLICATION_CREDENTIALS)
        throw new Error("GOOGLE_APPLICATION_CREDENTIALS is set: unset it and use `gcloud auth application-default login` as the owner");
      delete process.env.FIRESTORE_EMULATOR_HOST;
      app = initializeApp({ credential: applicationDefault(), projectId: PROJECT });
    } else {
      process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8188";
      app = initializeApp({ projectId: process.env.GCLOUD_PROJECT ?? PROJECT });
      console.log(`Emulator ${process.env.FIRESTORE_EMULATOR_HOST}, database ${DATABASE}`);
    }
    const db = getFirestore(app, DATABASE);
    const todo = await plan(db);
    report(todo);
    if (!todo.changes.length) return;
    if (prod && (await answer(`Write these to PRODUCTION project ${PROJECT}, database ${DATABASE}? (y/n) `)) !== "y")
      throw new Error("cancelled; nothing written");
    await apply(db, todo.changes);
    console.log("Done.");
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
