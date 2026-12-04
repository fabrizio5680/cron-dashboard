#!/usr/bin/env node
// Refuses a dist/ built for tests: run after `npm run build` and before `firebase deploy`. A shell that still has
// VITE_EMULATORS or VITE_FAKE_GOOGLE set from an e2e run builds a site that talks to localhost or draws the fake map.
//   node scripts/check-prod-build.mjs [distDir]
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Strings only a test build carries: the emulator host (firebase.ts) and an e2e fixture id (google/e2e-fixtures.ts).
const MARKERS = { "127.0.0.1": "an emulator build (VITE_EMULATORS=1)", "g-rookies": "a fake Google build (VITE_FAKE_GOOGLE=1)" };

export function testBuildMarkers(dist) {
  const assets = join(dist, "assets");
  const js = readdirSync(assets).filter((f) => f.endsWith(".js")).map((f) => readFileSync(join(assets, f), "utf8")).join("\n");
  return Object.entries(MARKERS).filter(([m]) => js.includes(m)).map(([, why]) => why);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = process.argv[2] ?? fileURLToPath(new URL("../dist", import.meta.url));
  const found = testBuildMarkers(dist);
  if (found.length) {
    console.error(`Refusing to deploy: ${dist} is ${found.join(" and ")}. Unset the variable and rebuild.`);
    process.exit(1);
  }
  console.log("dist is a production build.");
}
