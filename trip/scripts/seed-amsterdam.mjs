#!/usr/bin/env node
// One-off: create the Amsterdam Trip with its two Interests and 15 Places, and add the owner to the allowlist.
//   node trip/scripts/seed-amsterdam.mjs --start YYYY-MM-DD --end YYYY-MM-DD [--prod]
// Emulator (127.0.0.1:8188) by default. --prod writes as the owner through application-default credentials
// (`gcloud auth application-default login`), never the Hermes service account.
// Matching uses Places Text Search (New) with PLACES_SERVER_KEY from ~/.config/trip-map/maps.env.
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { pickColour } from "../src/interests/colour.ts";

export const OWNER = "fabrizio5680@gmail.com";
const PROJECT = "cron-dashboard-fb5680";
const DATABASE = "trip-map";
const CENTRE = { lat: 52.3731, lng: 4.8926 }; // the Dam
// Text Search accepts only a rectangle for locationRestriction: roughly the Amsterdam municipality.
const AMSTERDAM = { low: { latitude: 52.278, longitude: 4.728 }, high: { latitude: 52.431, longitude: 5.079 } };

const COFFEESHOP = "Coffeeshop";
const BAR = "Smoker-friendly bar";
// [typed name, Interest, Text Search query]. The typed name is what gets stored, never Google's.
const PLACES = [
  ["Rookies", COFFEESHOP, "Rookies coffeeshop Korte Leidsedwarsstraat Amsterdam"],
  ["Original Dampkring", COFFEESHOP, "Dampkring coffeeshop Handboogstraat Amsterdam"],
  ["Siberië", COFFEESHOP, "Siberie coffeeshop Brouwersgracht Amsterdam"],
  ["Abraxas", COFFEESHOP, "Abraxas coffeeshop Jonge Roelensteeg Amsterdam"],
  ["Family First", COFFEESHOP, "Family First coffeeshop Amsterdam"],
  ["Jolly Joker", COFFEESHOP, "Jolly Joker coffeeshop Amsterdam"],
  ["Green Place", COFFEESHOP, "Green Place coffeeshop Amsterdam"],
  ["Grey Area", COFFEESHOP, "Grey Area coffeeshop Oude Leliestraat Amsterdam"],
  ["1e Hulp", COFFEESHOP, "1e Hulp coffeeshop Amsterdam"],
  ["Boerejongens", COFFEESHOP, "Boerejongens coffeeshop Utrechtsestraat Amsterdam"],
  ["Prix d'Ami", COFFEESHOP, "Prix d'Ami coffeeshop Haringpakkerssteeg Amsterdam"],
  ["Barney's Coffeeshop", COFFEESHOP, "Barney's Coffeeshop Haarlemmerstraat Amsterdam"],
  ["Barney's Uptown", BAR, "Barney's Uptown Haarlemmerstraat Amsterdam"],
  ["Kashmir Lounge", BAR, "Kashmir Lounge Jan Pieter Heijestraat Amsterdam"],
  ["Café Hill Street Blues", BAR, "Hill Street Blues Nieuwmarkt Amsterdam"],
];
const NOTES = { "Café Hill Street Blues": "Reconfirm smoking" };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const USAGE = "usage: seed-amsterdam --start YYYY-MM-DD --end YYYY-MM-DD [--prod]";

function km(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// search(query) => { id, location: {lat, lng}, name, address } | null. ask(question) => Promise<boolean>.
// Google's name and address are shown for the review only and never written (EEA terms).
export async function seed(db, { start, end, search, ask, log = console.log }) {
  const mine = await db.collection("trips").where("createdBy", "==", OWNER).where("name", "==", "Amsterdam").limit(1).get();
  if (!mine.empty) throw new Error(`${OWNER} already has a Trip named Amsterdam (trips/${mine.docs[0].id}); nothing written`);

  const rows = [];
  for (const [name, interest, query] of PLACES) rows.push({ name, interest, hit: await search(query) });
  log("typed name | Google name | address | km from the Dam");
  for (const { name, hit } of rows)
    log(hit ? `${name} | ${hit.name} | ${hit.address} | ${km(CENTRE, hit.location).toFixed(1)}` : `${name} | no match | | `);
  const keep = [];
  for (const row of rows) if (row.hit && (await ask(`Keep ${row.name} = ${row.hit.name}? (y/n) `))) keep.push(row);

  const batch = db.batch();
  const trip = db.collection("trips").doc();
  const now = FieldValue.serverTimestamp();
  const added = { addedBy: OWNER, addedAt: now };
  batch.create(trip, { name: "Amsterdam", startDate: start, endDate: end, timeZone: "Europe/Amsterdam", memberEmails: [OWNER], createdBy: OWNER, createdAt: now });
  const interests = [];
  const interestId = {};
  for (const name of [COFFEESHOP, BAR]) {
    const color = pickColour(interests, name);
    interests.push({ name, color });
    const ref = trip.collection("interests").doc();
    interestId[name] = ref.id;
    batch.create(ref, { name, color, ...added });
  }
  for (const { name, interest, hit } of keep)
    batch.create(trip.collection("places").doc(), {
      name, note: NOTES[name] ?? "", interestId: interestId[interest],
      googlePlaceId: hit.id, position: hit.location, positionSource: "google", positionFetchedAt: now, ...added,
    });
  batch.set(db.doc("config/tripCreators"), { emails: FieldValue.arrayUnion(OWNER) }, { merge: true });
  await batch.commit();
  log(`Created trips/${trip.id} with ${keep.length} of ${PLACES.length} Places. Add the dropped ones in the app.`);
  return trip.id;
}

// Places Text Search (New), restricted to Amsterdam, best hit only. displayName and formattedAddress are Pro fields:
// 15 calls once, for the review table.
const textSearch = (key) => async (textQuery) => {
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.id,places.location,places.displayName,places.formattedAddress" },
    body: JSON.stringify({ textQuery, pageSize: 1, locationRestriction: { rectangle: AMSTERDAM } }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`Text Search failed for "${textQuery}": ${body.error?.message ?? res.status}`);
  const p = body.places?.[0];
  return p ? { id: p.id, location: { lat: p.location.latitude, lng: p.location.longitude }, name: p.displayName?.text, address: p.formattedAddress } : null;
};

async function main(argv) {
  const arg = (flag) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined);
  const start = arg("--start");
  const end = arg("--end");
  const prod = argv.includes("--prod");
  if (!DATE.test(start ?? "") || !DATE.test(end ?? "") || end < start) throw new Error(USAGE);

  const envFile = join(homedir(), ".config/trip-map/maps.env");
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const key = process.env.PLACES_SERVER_KEY;
  if (!key) throw new Error(`PLACES_SERVER_KEY is not set: add the Places-only server key to ${envFile} (see docs/agents/runbook.md)`);

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ask = async (q) => (await rl.question(q)).trim().toLowerCase() === "y";
  try {
    let app;
    if (prod) {
      if (process.env.GOOGLE_APPLICATION_CREDENTIALS)
        throw new Error("GOOGLE_APPLICATION_CREDENTIALS is set: unset it and use `gcloud auth application-default login` as the owner");
      delete process.env.FIRESTORE_EMULATOR_HOST;
      if (!(await ask(`Write to PRODUCTION project ${PROJECT}, database ${DATABASE}? (y/n) `))) throw new Error("cancelled; nothing written");
      app = initializeApp({ credential: applicationDefault(), projectId: PROJECT });
    } else {
      process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8188";
      app = initializeApp({ projectId: process.env.GCLOUD_PROJECT ?? PROJECT });
      console.log(`Emulator ${process.env.FIRESTORE_EMULATOR_HOST}, database ${DATABASE}`);
    }
    await seed(getFirestore(app, DATABASE), { start, end, search: textSearch(key), ask });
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
