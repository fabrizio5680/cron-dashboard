import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";

// Same project (and so the same Auth) as the cron dashboard; the web config is public.
const firebaseConfig = {
  apiKey: "AIzaSyB1vOVsEXKglQIggxMRyeU_go6T-Wq-VtE",
  // The trip site itself serves /__/auth/*, so redirect sign-in in the installed app stays first-party.
  authDomain: "trip-map-fb5680.web.app",
  projectId: "cron-dashboard-fb5680",
  appId: "1:374857071609:web:c52a5a92f97447bd815b28",
};

// The trip app's own named Firestore database (rules: firebase/trip.rules).
export const TRIP_DATABASE = "trip-map";

// Must match firebase.json "emulators" (asserted in config.test.ts).
export const EMULATOR_PORTS = { auth: 9399, firestore: 8188 };

export function connectFirebase() {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  // The cache lives on the device (IndexedDB, shared by open tabs), so a Trip opens and edits queue with no signal.
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }, TRIP_DATABASE);
  // E2E builds (VITE_EMULATORS=1) talk to the local Auth/Firestore emulators.
  if (import.meta.env.VITE_EMULATORS === "1") {
    connectAuthEmulator(auth, `http://127.0.0.1:${EMULATOR_PORTS.auth}`, { disableWarnings: true });
    connectFirestoreEmulator(db, "127.0.0.1", EMULATOR_PORTS.firestore);
  }
  return { auth, db };
}
