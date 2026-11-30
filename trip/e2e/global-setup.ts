import { loadTripRules } from "./emulator";

export default async function globalSetup() {
  if (process.env.FIRESTORE_EMULATOR_HOST) await loadTripRules();
}
