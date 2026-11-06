import { getApp, getApps, initializeApp } from "firebase/app";
import { firebaseConfig } from "../firebase";
import { maybeConnectEmulators } from "../cms/emulators";

// The blog pages' Firebase app (/ and /job share it).
export function blogApp() {
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  maybeConnectEmulators(app);
  return app;
}
