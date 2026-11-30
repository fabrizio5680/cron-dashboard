# 15: App skeleton with sign-in and an empty Trip list

Status: resolved
Blocked by: None (can start immediately)
Spec: `.scratch/trip-map/spec.md`

**What to build:** a Member opens the new standalone trip map app, signs in with Google, and lands on an empty Trip list, running locally against the emulators. This ticket lays down everything the later slices stand on: the trip app (Vite + React + TS), its own Hosting target `trip` (site `trip-map-fb5680`) alongside the dashboard's, the named Firestore database `trip-map` with its own deny-by-default rules file, the three test seams, and the repo check script steps. Answer the open question first: can the Firestore emulator serve the named database? If not, run the trip rules against the default database under a separate emulator project ID, as the spec allows.

- [x] Signing in with Google (Auth emulator) shows "No Trips yet"; signing out returns to sign-in
- [x] An unverified email is refused at the rules layer
- [x] `firebase.json` serves the dashboard and the trip app as separate Hosting targets; the dashboard build and deploy are unchanged
- [x] The trip rules are wired through the `firestore` array for database `trip-map`, and the dashboard's default-database rules are unchanged
- [x] The trip rules test file runs under the existing firebase test command, with a first passing case (deny when not signed in)
- [x] Vitest runs in the trip app with one passing test
- [x] Playwright runs the trip app against the Auth and Firestore emulators. The Google adapter interface exists (search places, get place location, compute matrix for one mode), with a deterministic fake the e2e injects
- [x] The repo check script runs the trip typecheck and unit tests by default, and the trip rules and e2e under `--full`
- [x] Maps key and Map ID come from `~/.config/trip-map/maps.env` at build time; nothing secret is committed

## Comments

Built on branch `trip/15-skeleton`.

- **Named database answer:** the emulator serves `trip-map` on demand, but with two entries in the `firestore` array it loads no rules at all (allow-all on every database). So each Playwright suite loads its rules in `globalSetup` by `PUT /emulator/v1/projects/<p>/databases/<db>:securityRules` and fails unless an anonymous read gets 403: `trip/e2e/emulator.ts` (`loadTripRules`) for `trip-map`, `web/e2e/global-setup.ts` for `(default)`. Rules tests use `@firebase/rules-unit-testing` under project `demo-trip-map` (default database), because it can't address a named one: `firebase/test/trip.rules.test.js`, picked up by `npm test --prefix firebase`.
- **Hosting:** `hosting` is an array with targets `dashboard` and `trip` (`.firebaserc`). The web deploy is now `firebase deploy --only hosting:dashboard` (dry run checked); trip deploy is `npm run deploy --prefix trip`. The `trip-map-fb5680` site and the prod `trip-map` database don't exist yet (ticket 26).
- **Rules so far** (`firebase/trip.rules`): deny by default; a verified caller reads a Trip whose `memberEmails` holds their lowercased email. Ticket 16 adds the rest.
- **Google adapter:** interface in `trip/src/google/adapter.ts` (`searchPlaces`, `getPlaceLocation`, `computeMatrix(mode, origins, destinations, departure?)` returning minutes or null), injected through `GoogleContext` / `useGoogle()`. The fake is `trip/src/google/fake.ts` (`createFakeGoogle(fixtures)`: search filters `label` by substring, location by id, minutes from a `"lat,lng>lat,lng"` table). `trip/src/main.tsx` uses the fake with `E2E_FIXTURES` (`trip/src/google/e2e-fixtures.ts`, empty for now: add fixtures there and import them in specs) when built with `VITE_FAKE_GOOGLE=1`. The live adapter `trip/src/google/live.ts` is a stub that rejects; tickets 18, 21 and 24 build it. Call counting (ticket 22) is not built.
- **Build env:** `trip/vite.config.ts` loads `~/.config/trip-map/maps.env` with `process.loadEnvFile` if present, so `VITE_MAPS_KEY` / `VITE_MAP_ID` reach `import.meta.env` (typed in `trip/src/vite-env.d.ts`). `VITE_EMULATORS=1` connects Auth/Firestore emulators.
- **Running trip tests:** `npm test --prefix trip` (Vitest), `npm run test:e2e:emulators --prefix trip` (builds with both flags, serves `dist/` with `vite preview` on 4174, project `cron-dashboard-fb5680`). Seed/wipe helpers over REST on `trip-map` and the emulator Google sign-in are in `trip/e2e/emulator.ts`. `scripts/check.sh` runs trip typecheck and unit tests by default and trip e2e under `--full`; CI runs `npm ci --prefix trip`.
- Both Playwright configs use `workers: 1`: spec files share one emulator database. The web e2e `data.spec` was failing before this ticket because it raced `dashboard.spec`.
