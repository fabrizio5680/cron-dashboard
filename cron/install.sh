#!/usr/bin/env bash
# Install the sweeper + user systemd timer. Run from any checkout; agent runs from the main checkout.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
npm ci --prefix /home/ubuntu/git/cron-dashboard/agent
install -m 755 "$HERE/post-hermes-runs.sh" "$HOME/.local/bin/post-hermes-runs"
mkdir -p "$HOME/.config/systemd/user"
cp "$HERE"/systemd/hermes-dashboard-post.{service,timer} "$HOME/.config/systemd/user/"
systemctl --user daemon-reload
systemctl --user enable --now hermes-dashboard-post.timer
