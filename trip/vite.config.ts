import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// VITE_MAPS_KEY and VITE_MAP_ID live outside the repo; Vite reads VITE_* from the process env at build time.
const mapsEnv = join(homedir(), ".config/trip-map/maps.env");
if (existsSync(mapsEnv)) process.loadEnvFile(mapsEnv);

export default defineConfig({ plugins: [react()] });
