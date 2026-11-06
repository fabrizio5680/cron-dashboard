import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import type { FirebaseApp } from "firebase/app";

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
