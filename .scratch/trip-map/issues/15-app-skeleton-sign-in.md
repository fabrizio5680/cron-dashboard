# 15: App skeleton with sign-in and an empty Trip list

Status: ready-for-agent
Blocked by: None (can start immediately)
Spec: `.scratch/trip-map/spec.md`

**What to build:** a Member opens the new standalone trip map app, signs in with Google, and lands on an empty Trip list, running locally against the emulators. This ticket lays down everything the later slices stand on: the trip app (Vite + React + TS), its own Hosting target `trip` (site `trip-map-fb5680`) alongside the dashboard's, the named Firestore database `trip-map` with its own deny-by-default rules file, the three test seams, and the repo check script steps. Answer the open question first: can the Firestore emulator serve the named database? If not, run the trip rules against the default database under a separate emulator project ID, as the spec allows.

- [ ] Signing in with Google (Auth emulator) shows "No Trips yet"; signing out returns to sign-in
- [ ] An unverified email is refused at the rules layer
- [ ] `firebase.json` serves the dashboard and the trip app as separate Hosting targets; the dashboard build and deploy are unchanged
- [ ] The trip rules are wired through the `firestore` array for database `trip-map`, and the dashboard's default-database rules are unchanged
- [ ] The trip rules test file runs under the existing firebase test command, with a first passing case (deny when not signed in)
- [ ] Vitest runs in the trip app with one passing test
- [ ] Playwright runs the trip app against the Auth and Firestore emulators. The Google adapter interface exists (search places, get place location, compute matrix for one mode), with a deterministic fake the e2e injects
- [ ] The repo check script runs the trip typecheck and unit tests by default, and the trip rules and e2e under `--full`
- [ ] Maps key and Map ID come from `~/.config/trip-map/maps.env` at build time; nothing secret is committed
