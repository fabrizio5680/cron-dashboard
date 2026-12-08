#!/usr/bin/env bash
# Builds for the emulators and runs Playwright inside them; extra arguments go to Playwright (a file, -g "title").
set -euo pipefail
cd "$(dirname "$0")/.."
VITE_EMULATORS=1 VITE_FAKE_GOOGLE=1 npm run build
cd ..
scripts/emulator-lock.sh firebase emulators:exec --only auth,firestore --project cron-dashboard-fb5680 \
  "npx --prefix trip playwright test -c trip/playwright.config.ts $(printf '%q ' "$@")"
