#!/usr/bin/env bash
# One check command for the repo. Fast parts by default; add --full for emulator suites (needs java + firebase CLI).
set -euo pipefail
cd "$(dirname "$0")/.."

step() { printf '\n== %s\n' "$*"; }

# A fresh worktree has no node_modules, and npx then fails with misleading advice.
for d in web trip; do
  [ -d "$d/node_modules" ] || { echo "$d/node_modules missing: run npm ci --prefix $d" >&2; exit 1; }
done

step "payload rule: no command output passed as a jq argument (use --rawfile or stdin)"
if grep -rnE 'jq [^|]*--arg[^|]*"\$\((cat|<)' --include='*.sh' . --exclude-dir=node_modules; then
  echo "found jq --arg with inline file content: >128KB overflows the per-argument limit" >&2; exit 1
fi

step "no emoji as icons in the trip app (draw a Pictogram: trip/src/interests/pictogram.tsx)"
if grep -rnP '[\x{1F000}-\x{1FAFF}\x{2600}-\x{27BF}\x{2B50}\x{2B55}]' trip/src --include='*.tsx' --include='*.ts' --exclude='*.test.ts' --exclude='e2e-fixtures.ts'; then
  echo "emoji found: user text may hold emoji, but the app's own icons are drawn Pictograms" >&2; exit 1
fi

step "shellcheck"
shellcheck -S warning cron/*.sh cron/test/*.sh scripts/*.sh .githooks/*

step "sweeper tests"
bash cron/test/post-hermes-runs.test.sh

step "web typecheck"
(cd web && npx tsc --noEmit)

step "web unit tests"
npm test --prefix web --silent

step "trip typecheck"
(cd trip && npx tsc --noEmit)

step "trip unit tests"
npm test --prefix trip --silent

if [ "${1:-}" = "--full" ]; then
  step "agent tests (emulators)";  npm test --prefix agent --silent
  step "rules tests (emulators)";  npm test --prefix firebase --silent
  step "web e2e (emulators)";      npm run test:e2e:emulators --prefix web --silent
  step "trip e2e (emulators)";     npm run test:e2e:emulators --prefix trip --silent
  step "trip seed (emulators)";    npm run test:seed --prefix trip --silent
fi

printf '\nall checks passed\n'
