import { defineConfig } from "@playwright/test";

// Runs against the Vite build in dist/ (built by `npm run test:e2e:emulators`).
const local = "http://127.0.0.1:4174";
export default defineConfig({
  testDir: "e2e",
  // Spec files share one emulator database and wipe it, so they must not run in parallel.
  workers: 1,
  globalSetup: "./e2e/global-setup.ts",
  use: { baseURL: local },
  webServer: { command: "npx vite preview --host 127.0.0.1 --port 4174 --strictPort", url: local },
});
