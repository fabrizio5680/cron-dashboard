import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { connectFirebase } from "./firebase";
import { GoogleContext } from "./google/adapter";
import { createFakeGoogle } from "./google/fake";
import { E2E_FIXTURES } from "./google/e2e-fixtures";
import { createLiveGoogle } from "./google/live";
import "./index.css";

const { auth, db } = connectFirebase();
const google = import.meta.env.VITE_FAKE_GOOGLE === "1" ? createFakeGoogle(E2E_FIXTURES) : createLiveGoogle(import.meta.env.VITE_MAPS_KEY);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GoogleContext value={google}>
      <App auth={auth} db={db} />
    </GoogleContext>
  </StrictMode>,
);
