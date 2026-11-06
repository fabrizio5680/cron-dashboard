import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import type { FirebaseApp } from "firebase/app";

// E2E builds (NEXT_PUBLIC_EMULATORS=1) talk to the local Auth/Firestore emulators (ports in firebase.json).
let emulatorsConnected = false;
export function maybeConnectEmulators(app: FirebaseApp | undefined) {
  if (!app || emulatorsConnected || process.env.NEXT_PUBLIC_EMULATORS !== "1") return;
  emulatorsConnected = true;
  connectAuthEmulator(getAuth(app), "http://127.0.0.1:9399", { disableWarnings: true });
  connectFirestoreEmulator(getFirestore(app), "127.0.0.1", 8188);
}
