// The deploy guard: a test build is refused, a production build passes. Runs with the other script tests (npm run test:seed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { testBuildMarkers } from "./check-prod-build.mjs";

const dist = (js) => {
  const d = mkdtempSync(join(tmpdir(), "dist-"));
  mkdirSync(join(d, "assets"));
  writeFileSync(join(d, "assets", "index.js"), js);
  return d;
};

test("a production build has no test markers; emulator and fake Google builds are named", () => {
  assert.deepEqual(testBuildMarkers(dist('initializeApp({projectId:"x"})')), []);
  assert.deepEqual(testBuildMarkers(dist('connect("http://127.0.0.1:9399")')), ["an emulator build (VITE_EMULATORS=1)"]);
  assert.equal(testBuildMarkers(dist('x="127.0.0.1";y="g-rookies"')).length, 2);
});
