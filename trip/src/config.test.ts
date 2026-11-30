import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { EMULATOR_PORTS, TRIP_DATABASE } from "./firebase";

const repoFile = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const firebaseJson = JSON.parse(repoFile("firebase.json"));

test("emulator ports match firebase.json", () => {
  const { emulators } = firebaseJson;
  expect(EMULATOR_PORTS).toEqual({ auth: emulators.auth.port, firestore: emulators.firestore.port });
});

test("firebase.json wires the trip rules to the app's database and keeps the dashboard's default rules", () => {
  expect(firebaseJson.firestore).toEqual([
    { database: "(default)", rules: "firebase/firestore.rules", indexes: "firebase/firestore.indexes.json" },
    { database: TRIP_DATABASE, rules: "firebase/trip.rules" },
  ]);
});

test("the trip app is its own Hosting target, serving the Vite build as a single-page app", () => {
  const trip = firebaseJson.hosting.find((h: { target: string }) => h.target === "trip");
  expect(trip.public).toBe("trip/dist");
  expect(trip.rewrites).toEqual([{ source: "**", destination: "/index.html" }]);
  expect(JSON.parse(repoFile(".firebaserc")).targets["cron-dashboard-fb5680"].hosting.trip).toEqual(["trip-map-fb5680"]);
});
