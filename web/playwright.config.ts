import { defineConfig } from "@playwright/test";

// Runs against the static export in out/ (run `npm run build` first), or a deployed site via BASE_URL.
const local = "http://127.0.0.1:4173";
export default defineConfig({
  testDir: "e2e",
  // Spec files share one emulator database and wipe it, so they must not run in parallel.
  workers: 1,
  globalSetup: "./e2e/global-setup.ts",
  use: { baseURL: process.env.BASE_URL ?? local },
  webServer: process.env.BASE_URL
    ? undefined
    : { command: "python3 -m http.server 4173 -b 127.0.0.1 -d out", url: local },
});
