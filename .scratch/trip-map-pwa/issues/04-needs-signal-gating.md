# 04: Disable what needs signal

Status: resolved
Blocked by: 03
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** offline, Members may only change existing things. See the spec's "Disabled offline" list.

- [x] Add Place and Add Stay are disabled with "Adding needs signal"
- [x] Disabled with "Needs signal": creating a Trip or Interest, every delete, add Member, leave, remove, Trip settings, Change place, Move pin, pin drag, Not on Google
- [x] The comparison shows "Travel times need signal" when offline and nothing is in session memory; minutes already in session memory stay
- [x] The position refresh (`trip/src/positions/positions.ts:39`) skips offline and runs on the next online load
- [x] Everything re-enables on the `online` event with no reload
- [x] e2e: offline, each gated control is disabled with its label; online again, they work

## Comments

Built on branch `pwa/04`.

- **`SignalButton`** (`trip/src/online.tsx`, next to `useOnline`): a `<button>` that, offline, is disabled and adds a small "Needs signal" after its own text, so a menu of gated items still says which is which. An `aria-label` gets ": Needs signal" appended (e.g. "Remove marco@…: Needs signal"). Class `.needs-signal` (`--ink-3`, 12px).
- **Gated with it:** New Trip, the Trip form's submit (Create Trip and Trip settings Save), the Trip settings and Delete Trip menu items, Delete this Trip, every card Delete and Yes, delete (`DeleteButton`), the Interest Add and Delete, Members Add, Remove, Leave Trip and Yes, leave, Change place, Move pin, Not on Google, and "Place again: <name>" (it opens Change place).
- **Add Place and Add Stay** are plain `disabled` buttons with one "Adding needs signal" beside them, not two copies.
- **Pin drag:** offline, every pin is passed as `locked`, which is what turns dragging off in `TripMap` (and hides the fake map's "Drag <name>").
- **Travel times:** `useMatrix` reads `useOnline()`. Offline with no session-memo hit, it sets `error: NEEDS_SIGNAL` ("Travel times need signal") with empty minutes, so no stale ones show, and makes no Google call. `online` is in the effect's deps, so the run happens by itself when signal returns. The comparison shows it as a `status`, not as the "times failed, retry" alert. The Place card's minutes table says it once in its caption.
- **Position refresh:** the `TripView` effect returns early offline and has `online` in its deps, so it also runs when signal returns (not only on the next load).
- **Not gated:** Save this view (a camera write on the Trip doc; not in the spec's list). The Add Place or Add Stay form if signal drops while it is open: its search needs Google and fails with the usual error, but a Place already picked could still be saved and queue. A Move pin or Not on Google tap already waiting when signal drops still writes.
- **e2e** (`trip/e2e/gating.spec.ts`): New Trip; the card, menu, Members and Interests controls offline and again online (a real Remove); Leave as a non-creator; travel times offline, from memory, and recomputed once online.
- **For 09:** check on the phone that the "Needs signal" text fits in the menu items and the card's action row.
