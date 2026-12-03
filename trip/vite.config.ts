import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// VITE_MAPS_KEY and VITE_MAP_ID live outside the repo; Vite reads VITE_* from the process env at build time.
const mapsEnv = join(homedir(), ".config/trip-map/maps.env");
if (existsSync(mapsEnv)) process.loadEnvFile(mapsEnv);

// Libraries change far less often than the app, so they get their own files and stay cached across deploys.
export default defineConfig({
  plugins: [
    react(),
    // The service worker is a build-only thing (off in `vite dev`); the e2e build registers it too. "prompt": a new
    // version waits until the Member taps Reload, so a half-filled form is never lost.
    VitePWA({
      strategies: "generateSW",
      registerType: "prompt",
      injectRegister: false, // registered by useRegisterSW in UpdateToast.tsx
      includeAssets: ["apple-touch-icon.png"],
      manifest: {
        name: "Trip map",
        short_name: "Trips",
        id: "/",
        start_url: "/",
        scope: "/",
        display: "standalone",
        theme_color: "#ffffff",
        background_color: "#ffffff",
        // Placeholders until ticket 02 of trip-map-pwa replaces them with the designed mark.
        icons: [
          { src: "pwa-192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512.png", sizes: "512x512", type: "image/png" },
          { src: "pwa-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["index.html", "assets/*"],
        navigateFallback: "index.html",
        navigateFallbackDenylist: [/^\/__\//], // Firebase's /__/auth/* and /__/firebase/* must reach the network
        // Only Google Fonts is cached at runtime. Maps, Places, Routes, Firebase and auth requests are never matched
        // here, so the worker leaves them alone: the Maps terms forbid caching map content.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === "https://fonts.googleapis.com",
            handler: "StaleWhileRevalidate",
            options: { cacheName: "google-fonts-stylesheets" },
          },
          {
            urlPattern: ({ url }) => url.origin === "https://fonts.gstatic.com",
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-webfonts",
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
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
