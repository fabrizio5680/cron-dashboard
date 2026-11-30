#!/usr/bin/env bash
# Runs a command while holding the machine-wide emulator lock, so sessions and worktrees take turns on the fixed emulator ports.
exec flock /tmp/cron-dashboard-emulators.lock "$@"
