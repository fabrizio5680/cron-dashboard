# 07: Where the standalone app lives

Type: grilling
Status: resolved
Blocked by: none

## Question

Where does the standalone trip map app's code live, and on what stack? Options: a new top-level directory in this repo as a second Hosting target, or a separate repo. Choices include Vite + React or a Next.js static export, how it deploys (`firebase.json` `hosting` array with `target`s), and whether it shares sign-in and Firestore rules with the cron dashboard or gets its own rules file section.

## Answer

Decided with the owner on 2026-11-29.

1. **Code**: a top-level `trip/` folder in this repo, sharing `firebase.json` and `.firebaserc` (project `cron-dashboard-fb5680`). `scripts/check.sh` gains `trip/` typecheck and unit-test steps. Rejected: a separate repo, because two `firebase.json` files deploying to one project would overwrite each other's rules and Hosting.
2. **Stack**: Vite + React + TypeScript as a static single-page app, with `@vis.gl/react-google-maps` and the Firebase JS SDK. The Maps key and Map ID go in at build time from `~/.config/trip-map/maps.env` (`VITE_MAPS_KEY`, `VITE_MAP_ID`). The key is visible in the bundle, so its allowed-website rule is what protects it. Rejected: a Next.js static export (a router and build rules a one-page app doesn't need) and plain HTML.
3. **Data**: a **named Firestore database `trip-map`** with its own rules file, `firebase/trip.rules`, wired through the `firestore` array in `firebase.json`. Rejected: collections in the dashboard's default database, where one rules file would serve two apps. Check during the build that the emulator suite runs the named database.
4. **Hosting**: site `trip-map-fb5680`, target `trip`, at `https://trip-map-fb5680.web.app`, deployed with `firebase deploy --only hosting:trip`. Add `https://trip-map-fb5680.web.app/*` to API key 3's allowed websites, with no port wildcard. Also set the per-API daily quotas on the key, which are still not set.
5. **Who uses it**: **multiple Google users with shared Trips**, using the project's shared Firebase Auth Google sign-in.
   - **Member**: a person with access to a Trip. The creator is the first Member and invites others by email. All Members are equal: they add, edit and delete Places and Stays, and invite others. Only the creator can delete the Trip.
   - **Access**: anyone can sign in, but sees only the Trips they are a Member of. **Creating a Trip** is limited to an allowlist of emails, kept in one Firestore document the owner edits in the console and starting with the owner. An invite is enough to let a travel mate in.
   - **Interests belong to a Trip**, shared by its Members, and can be copied from one of your earlier Trips when creating a new one. This replaces the earlier "global across Trips".
   - **Authorship**: Interests, Places and Stays each record the Member who added them ("added by"), shown on the Place card and Stay row and usable as a filter. Only who added each item is recorded, not who last edited it.
6. **Editing**: no admin screen. Everything is edited in the app, and the Firebase console (Firestore data viewer) is the emergency fallback. Rejected: a second FireCMS setup.
