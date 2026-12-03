# 04: Disable what needs signal

Status: ready-for-agent
Blocked by: 03
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** offline, Members may only change existing things. See the spec's "Disabled offline" list.

- [ ] Add Place and Add Stay are disabled with "Adding needs signal"
- [ ] Disabled with "Needs signal": creating a Trip or Interest, every delete, add Member, leave, remove, Trip settings, Change place, Move pin, pin drag, Not on Google
- [ ] The comparison shows "Travel times need signal" when offline and nothing is in session memory; minutes already in session memory stay
- [ ] The position refresh (`trip/src/positions/positions.ts:39`) skips offline and runs on the next online load
- [ ] Everything re-enables on the `online` event with no reload
- [ ] e2e: offline, each gated control is disabled with its label; online again, they work
