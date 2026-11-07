import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";
import { firebaseConfig } from "./firebase";

// Must match firebase.json "emulators" (asserted in config.test.ts).
export const EMULATOR_PORTS = { auth: 9399, firestore: 8188 };

// E2E builds (NEXT_PUBLIC_EMULATORS=1) talk to the local Auth/Firestore emulators.
let emulatorsConnected = false;
export function maybeConnectEmulators(app: FirebaseApp | undefined) {
  if (!app || emulatorsConnected || process.env.NEXT_PUBLIC_EMULATORS !== "1") return;
  emulatorsConnected = true;
  connectAuthEmulator(getAuth(app), `http://127.0.0.1:${EMULATOR_PORTS.auth}`, { disableWarnings: true });
  connectFirestoreEmulator(getFirestore(app), "127.0.0.1", EMULATOR_PORTS.firestore);
}

// The blog pages' Firebase app (/ and /job share it); /admin gets its own from FireCMS.
export function blogApp() {
  const fresh = !getApps().length;
  const app = fresh ? initializeApp(firebaseConfig) : getApp();
  // Offline reading: Firestore keeps what was read in IndexedDB and answers from it when the network is gone.
  if (fresh) initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  maybeConnectEmulators(app);
  return app;
}
