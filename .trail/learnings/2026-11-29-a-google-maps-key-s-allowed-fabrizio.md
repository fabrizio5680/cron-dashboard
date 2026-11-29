---
title: "A Google Maps key's allowed-website pattern with a port wildcard silently blocks Places and Routes"
author: Fabrizio
date: 2026-11-29
branch: master
cost: { minutes: 1, tokens: 1290 }
id: l-67324cd9
scope: repo
status: active
src: agent
---

## Decided
Restrict browser Maps keys with port-less patterns such as `http://localhost/*` (any port matches) and `https://<site>.web.app/*`.

## Tried and ruled out
`http://localhost:*/*` and `localhost:*/*` never match. Places (New) and Routes then return 403 ACCESS_DENIED "Permission denied on the service", not API_KEY_HTTP_REFERRER_BLOCKED. That looks like an account or billing block. Ruled out along the way: billing, quotas, Maps profile setup, key propagation, the project (a fresh project behaved the same), and server IP (the browser failed too).

## Watch out
Diagnose by making a temporary key with no website restriction. If it works, the restriction pattern is wrong.

In the code: `.scratch/trip-map/issues/06-provision-a-maps-key-and-map-id.md` (key itself lives outside git in `~/.config/trip-map/maps.env`).
