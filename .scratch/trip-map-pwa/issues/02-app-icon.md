# 02: The app icon

Status: resolved
Blocked by: 01
Spec: `.scratch/trip-map-pwa/spec.md`

**What to build:** our own icon, made with `/logo-design`: a pin over a folded-map line, `#0b57d0` on white. It must not imitate the Google Maps logo. It replaces ticket 01's placeholders at the same paths.

- [x] SVG source in `trip/public/icons/`
- [x] PNG 192, 512, 512 maskable (mark inside the safe zone), 180 `apple-touch-icon`
- [x] Passes the 16 px and one-colour tests from `/logo-design`
- [x] The owner approves the mark before it ships

## Comments

Built on branch `pwa/02`. Waiting on the owner: the last box stays open until the owner approves the mark.

- **The mark:** a solid pin (round head, round hole) whose tip stops just above the middle peak of a W-shaped fold line: four flat panels at exactly 30°, with miter joins and square-cut ends, so it reads as a folded paper map seen edge-on. One colour, `#0b57d0` on white. It is not the Google Maps logo: that one is a multicolour pin standing on a filled, coloured folded map. This one is a single-colour pin over a single line.
- **Process (`/logo-design`):** five concepts were tried (a rounded wave line, three panels, a single V fold, a W fold with a gap, and a W fold touching the tip). The W fold with a gap won: the rounded wave read as a moustache, and touching the tip blurred the join. `svg_audit.py` reports no issues on both masters: one colour, no strokes (outlines expanded), no text, no clean-angle near-misses.
- **Files:** `trip/public/icons/trip-icon.svg` (mark at 78% of the square) and `trip/public/icons/trip-icon-maskable.svg` (every point within 96% of the 40% safe-zone radius). Both are 512 viewBox with a white background. The PNGs replace ticket 01's placeholders under the same names: `pwa-192.png`, `pwa-512.png` and `apple-touch-icon.png` (180) come from `trip-icon.svg`; `pwa-maskable-512.png` comes from the maskable SVG. They were rendered with Playwright's Chromium at exact size, as opaque RGB. Re-render them from the SVGs if the mark changes. `vite.config.ts` and `index.html` are unchanged.
- **Tests:** at 16 px the pin, its hole and the fold line are still distinct. The one-colour (black) and reversed (white on blue) versions hold. The maskable icon survives both the 80% circle crop and a rounded-square crop.
- **For ticket 09:** check the installed icon on Android (maskable, adaptive launcher shape) and on iOS (home-screen `apple-touch-icon`).

The owner approved the mark on 2026-12-03.
