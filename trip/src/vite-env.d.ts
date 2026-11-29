/// <reference types="vite/client" />

interface ImportMetaEnv {
  // From ~/.config/trip-map/maps.env at build time (see vite.config.ts). Public in the bundle; the key's allowed websites protect it.
  readonly VITE_MAPS_KEY: string;
  readonly VITE_MAP_ID: string;
  // "1" in e2e builds: talk to the emulators, and use the fake Google adapter.
  readonly VITE_EMULATORS?: string;
  readonly VITE_FAKE_GOOGLE?: string;
}
