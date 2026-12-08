import { loadTripRules } from "./emulator";

export default async function globalSetup() {
  // A bare `playwright test` would skip every emulator test and still exit 0.
  if (!process.env.FIRESTORE_EMULATOR_HOST)
    throw new Error("No Firebase emulators. Run: npm run test:e2e:emulators --prefix trip -- [file] [-g title]");
  await loadTripRules();
}
