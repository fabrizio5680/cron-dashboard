# 05: "Map needs signal" and a cold start offline

Status: ready-for-agent
Blocked by: 01, 03
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** opened with no signal, a Trip shows its lists, and the map slot says "Map needs signal". See the spec's Map offline section.

- [ ] When the Maps script fails to load or the app starts offline, the map slot shows "Map needs signal"; lists, cards and the bar render as usual
- [ ] On the `online` event, the map mounts again without a reload
- [ ] A map already loaded stays up when signal drops
- [ ] e2e: load a Trip online, go offline, reload; the Trip's lists show, with "Map needs signal"; go online and the map mounts (the fake map in e2e)
