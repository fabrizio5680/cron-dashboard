import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// VITE_MAPS_KEY and VITE_MAP_ID live outside the repo; Vite reads VITE_* from the process env at build time.
const mapsEnv = join(homedir(), ".config/trip-map/maps.env");
if (existsSync(mapsEnv)) process.loadEnvFile(mapsEnv);

// Libraries change far less often than the app, so they get their own files and stay cached across deploys.
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 600, // the Firebase SDK alone is ~545 kB; it is cached on its own
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "firebase", test: /node_modules[\\/](@firebase|firebase)[\\/]/ },
            { name: "vendor", test: /node_modules[\\/]/ },
          ],
        },
      },
    },
  },
});
