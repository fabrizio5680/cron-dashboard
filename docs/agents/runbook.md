# Runbook: live system facts

Facts an agent cannot discover from the code. Commands live in each `package.json`; run `scripts/check.sh` (`--full` for emulator suites) before committing.

## Firebase

- Project `cron-dashboard-fb5680`, Blaze plan. Firestore `(default)` and Storage bucket `cron-dashboard-fb5680.firebasestorage.app`, both us-east1. Hosting: https://cron-dashboard-fb5680.web.app.
- Google sign-in provider is enabled (console-only; the API can't create its OAuth client).
- Service account `hermes-writer@cron-dashboard-fb5680.iam.gserviceaccount.com`; key at `~/.hermes/secrets/cron-dashboard-sa.json`, outside the repo. Admin SDK writes bypass the rules, so the rules gate only the owner's verified email.
- Emulator ports are non-default (8188 Firestore, 9198 Storage, 9399 Auth) because the defaults are taken by another emulator on this host. `firebase.json` is the source; a test asserts the web copy matches.
- Firestore has two databases: `(default)` (dashboard, `firebase/firestore.rules`) and `trip-map` (trip app, `firebase/trip.rules`). With two entries in `firebase.json` the emulator loads no rules (allow-all), so each e2e suite's Playwright `globalSetup` PUTs its rules file onto its database and fails if rules aren't enforced. `trip-map` must be created in prod before its rules deploy (ticket 26).
- Hosting has two targets in `.firebaserc`: `dashboard` (site `cron-dashboard-fb5680`) and `trip` (site `trip-map-fb5680`). Deploy only one with `--only hosting:<target>`; a bare `--only hosting` deploys both.
- Trip look review: `npm run capture --prefix trip` screenshots the Trip view on a real Google basemap against seeded emulators (trip/captures/). Trip deploy (`npm run deploy --prefix trip`) refuses a dist/ built for tests (`trip/scripts/check-prod-build.mjs`).
- Trip seed (`npm run seed:amsterdam --prefix trip -- --start YYYY-MM-DD --end YYYY-MM-DD [--prod]`) matches Places with `PLACES_SERVER_KEY` from `~/.config/trip-map/maps.env`: a second Maps key restricted to the Places API (New) with no website rule, separate from the browser key `VITE_MAPS_KEY`. It doesn't exist until ticket 26; the script stops when it's missing. Emulator by default; `--prod` uses the owner's `gcloud auth application-default login` and refuses if `GOOGLE_APPLICATION_CREDENTIALS` is set.
- Deploy web with `npm run deploy --prefix web`. A build made with `NEXT_PUBLIC_EMULATORS=1` points the live site at localhost; it is for e2e only.
- A new hosting site's `<site>.web.app` and `<site>.firebaseapp.com` must be added to Firebase Auth's authorized domains, or sign-in fails with `auth/unauthorized-domain`.
- The seed and backfill scripts take piped answers (`yes y | …`), one line per prompt.

## Hermes crons

- Hermes runs the jobs in-process (5 LLM prompt jobs, 1 `no_agent` script) and has no post-run hook. Posting is done by the sweeper `cron/post-hermes-runs.sh`, installed to `~/.local/bin/post-hermes-runs` and run every 2 min by the user systemd timer `hermes-dashboard-post.timer`.
- The sweeper runs the agent from the main checkout, `/home/ubuntu/git/cron-dashboard/agent`. Keep that checkout on a branch containing `agent/`, with `npm ci` done.
- Sweeper state: `~/.hermes/cron/dashboard-posted.txt` (posted run ids) and `.failures` (consecutive failures; one Telegram alert via `hermes send` at 3).
- Installing or changing systemd units and `~/.local/bin` is the user's step: hand them `bash cron/install.sh`.
- `~/.hermes/cron/jobs.json` is the user's live config; a backup from the original rollout is `jobs.json.bak-20261106T-cron-dashboard`.

## FireCMS gotchas

- FireCMS 3.5 cannot edit through a `collectionGroup` collection (the form loses the parent path). Use one collection per `categories/{slug}/posts`.
- Wrap the app in `<FireCMSi18nProvider>`, else "j.on is not a function".
- FireCMS deletes and re-creates the default Firebase app; link between `/` and `/admin` with full page loads.

## Branches, worktrees and checks

- The base branch is `master`. The `gh` token can't create pull requests or change repo settings (default branch, protection), so the owner does both in the browser (pull requests from `/compare/master...<branch>`).
- No CI: the pre-commit hook runs `scripts/check.sh`, and the pre-push hook runs `scripts/check.sh --full` (about 4 min), so run `git push` in the background.
- One trip e2e file or test: `npm run test:e2e:emulators --prefix trip -- lists.spec.ts -g "<title>"`. A bare `npx playwright test` stops, as it has no emulators.
- Emulator suites take turns through `scripts/emulator-lock.sh` (a `flock` on `/tmp/cron-dashboard-emulators.lock`); every `emulators:exec` npm script uses it. Start a long-running `firebase emulators:start` through it too, or other sessions' suites fail with "port taken".
- A SessionStart hook (`scripts/session-freshness.sh`) says when the checkout lacks commits from `origin/master`. The main checkout can sit on an old branch for days; scope and branch new work from `origin/master`.
- Parallel builds (one worktree per ticket under `.claude/worktrees/`):
  1. `git worktree add .claude/worktrees/<name> -b <branch> <integration-branch>`; a reused worktree first passes `git merge-base --is-ancestor <integration-branch> HEAD`, else reset onto it.
  2. `npm ci --prefix web` and `npm ci --prefix trip` in the worktree; `scripts/check.sh`, which the pre-commit hook runs, needs both.
  3. Run emulator suites through their npm scripts; the lock above makes worktrees take turns.
  4. Before saying a branch contains a commit, or merging one branch into another, check with `git merge-base --is-ancestor`.
