import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { connectFirebase } from "./firebase";
import { GoogleContext } from "./google/adapter";
import { createFakeGoogle } from "./google/fake";
import { E2E_FIXTURES } from "./google/e2e-fixtures";
import { createLiveGoogle } from "./google/live";
import { captureInstallPrompt } from "./install";
import { OfflineBanner } from "./online";
import { UpdateToast } from "./UpdateToast";
import "@fontsource-variable/archivo/wght.css";
import "./index.css";

captureInstallPrompt();
const { auth, db } = connectFirebase();
const fake = import.meta.env.VITE_FAKE_GOOGLE === "1" ? createFakeGoogle(E2E_FIXTURES) : undefined;
// e2e reads the fake's matrix call counts and makes a mode fail through this handle.
if (fake) (window as unknown as { fakeGoogle: typeof fake }).fakeGoogle = fake;
const google = fake ?? createLiveGoogle(import.meta.env.VITE_MAPS_KEY);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GoogleContext value={google}>
      <App auth={auth} db={db} />
      <OfflineBanner />
      <UpdateToast />
    </GoogleContext>
  </StrictMode>,
);
