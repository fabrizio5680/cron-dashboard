#!/usr/bin/env bash
# PROTOTYPE: serve the Stay-comparison prototype on http://localhost:5173 (key read from ~/.config/trip-map/maps.env, never committed).
set -euo pipefail
cd "$(dirname "$0")"
set -a; . ~/.config/trip-map/maps.env; set +a
umask 077
printf 'window.CONFIG = { key: "%s", mapId: "%s" };\n' "$VITE_MAPS_KEY" "$VITE_MAP_ID" > config.js
echo "http://localhost:5173/?variant=A  (tunnel: ssh -N -L 5173:localhost:5173 <host>)"
exec python3 -I -m http.server 5173 --bind 127.0.0.1
