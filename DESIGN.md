---
name: Cron Dashboard
description: A night periodicals reading room for the owner's Hermes cron Runs.
colors:
  cloth: "oklch(0.225 0.024 162)"
  cloth-deep: "oklch(0.185 0.02 162)"
  cloth-lift: "oklch(0.265 0.026 162)"
  rule: "oklch(0.36 0.026 160)"
  rule-soft: "oklch(0.36 0.026 160 / 0.55)"
  bone: "oklch(0.92 0.018 92)"
  bone-dim: "oklch(0.76 0.02 120)"
  brass: "oklch(0.78 0.11 84)"
  oxblood: "oklch(0.52 0.15 24)"
  oxblood-ink: "oklch(0.72 0.13 26)"
  slate: "oklch(0.66 0.03 240)"
typography:
  display:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(2rem, 4.4vw, 3.25rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.025em"
    fontVariation: "\"wdth\" 118"
  headline:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(1.75rem, 3.6vw, 2.75rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontVariation: "\"wdth\" 112"
  spine:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(1.4rem, 2.6vw, 2rem)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.015em"
    fontVariation: "\"wdth\" 108"
  title:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "clamp(1.5rem, 2.6vw, 2rem)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.65
    fontFeature: "\"onum\", \"pnum\""
  body-ui:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    fontFeature: "\"tnum\""
  label:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    letterSpacing: "0.08em"
    fontFeature: "\"tnum\""
  mono:
    fontFamily: "ui-monospace, SF Mono, Menlo, Consolas, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
    fontFeature: "\"tnum\""
rounded:
  none: "0px"
spacing:
  gutter: "clamp(16px, 4vw, 56px)"
  xs: "6px"
  sm: "10px"
  md: "20px"
  lg: "28px"
  xl: "48px"
  xxl: "64px"
components:
  button-primary:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.cloth-deep}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.7em 1.1em"
  button-primary-hover:
    backgroundColor: "{colors.brass}"
    textColor: "{colors.cloth-deep}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.bone}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.7em 1.1em"
  button-quiet-hover:
    textColor: "{colors.brass}"
  spine-tall:
    textColor: "{colors.bone}"
    typography: "{typography.spine}"
    padding: "22px 8px 22px 0"
  spine-tall-hover:
    backgroundColor: "{colors.cloth-lift}"
    textColor: "{colors.brass}"
  spine-compact:
    textColor: "{colors.bone-dim}"
    typography: "{typography.body-ui}"
    padding: "14px 20px 14px 12px"
  spine-compact-hover:
    backgroundColor: "{colors.cloth-lift}"
    textColor: "{colors.bone}"
  job-menu-item:
    textColor: "{colors.bone-dim}"
    typography: "{typography.body-ui}"
    padding: "18px 16px"
  job-menu-item-current:
    backgroundColor: "{colors.cloth-deep}"
    textColor: "{colors.bone}"
  back-issue:
    textColor: "{colors.bone-dim}"
    padding: "10px 8px 10px 4px"
  back-issue-selected:
    backgroundColor: "{colors.cloth-deep}"
    textColor: "{colors.bone}"
  plate:
    backgroundColor: "{colors.cloth-deep}"
    textColor: "{colors.bone}"
    typography: "{typography.mono}"
    rounded: "{rounded.none}"
    padding: "20px 22px"
---

# Design System: Cron Dashboard

## Overview

**Creative North Star: "The Night Periodicals Room"**

The Dashboard and Job page are a reading room after hours. Every Job is a periodical on a rack and every Post is one issue of it. The ground is deep, desaturated bookcloth green; text is bone ink; structure comes only from hairline rules in a lighter cloth. Nothing is boxed into cards. The Dashboard is a rack of spines: trouble stands tall, health lies in one low row. The Job page is a reading desk: a heavy grotesk masthead over a report set like a good periodical.

The room is quiet on purpose. Healthy Jobs recede into dim ink and hairline notches, so the eye lands only on fail, warning and Stale. Colour is rationed: three status pigments plus brass as the single interaction colour. Status is never carried by hue alone; the notch changes form. There is no texture, paper grain, or ornament. The cloth is a flat colour and the rules are plain lines.

Two type voices split the work. Archivo, a wide grotesk, sets everything scanned: mastheads, spines, menus, labels, figures. Source Serif 4 sets everything read: issue titles, report bodies, back-issue titles. Scope: the `.room` surfaces only. `/admin` (FireCMS) keeps its own styling and is outside this system.

**Key Characteristics:**
- Dark bookcloth ground, bone ink, hairline rules; dark only (owner requirement).
- Status by form: the notch is solid, outlined, or a hairline.
- Healthy recedes; trouble is tall and bright.
- Wide grotesk for scanning, text serif for reading, tabular figures for data.
- Square corners everywhere; no cards, no texture, no ornament.

## Colors

A low-chroma green-black room lit by bone ink, with three status pigments and brass doing double duty as warning and as the hand's colour.

### Primary
- **Lamp Brass** (`brass`): the only interaction colour. Hover on links, spine names and buttons; the focus ring (2px, offset 3px); text selection at 35% alpha; native `accent-color`. Also the warning pigment, always paired with the outlined notch so the two roles never rely on hue.

### Secondary
- **Oxblood** (`oxblood`): fail. Fills the solid notch, edged by an inset 1px line of Oxblood Ink.
- **Oxblood Ink** (`oxblood-ink`): the readable form of fail. Fail status words and error messages (`room-alert`).

### Tertiary
- **Slate** (`slate`): success. Deliberately quiet; the success notch is a 1px slate line and the status word is slate.

### Neutral
- **Bookcloth** (`cloth`): page ground of every room surface, and the drawer.
- **Deep Cloth** (`cloth-deep`): sunk surfaces. Code plates, inline code, the current Job tab, the selected back issue, primary button text.
- **Lifted Cloth** (`cloth-lift`): hover wash on spines, menu items and back issues. Never a resting fill.
- **Cloth Rule** (`rule`): every hairline, button outline for the quiet button, link underline at rest, scrollbar thumb.
- **Soft Rule** (`rule-soft`): dividers between back issues, where a full rule would stripe.
- **Bone** (`bone`): primary ink, primary button fill.
- **Dim Bone** (`bone-dim`): secondary ink. Issue subtitles on spines, metadata, healthy spines at rest, table heads, blockquotes, list markers.

### Named Rules
**The Form Before Hue Rule.** Every status mark differs by shape as well as colour: fail solid, warning outlined, success a hairline. A status shown by colour alone is a bug.

**The One Hand Rule.** Brass is the only colour that answers the pointer or keyboard. Oxblood and Slate never appear as hover, focus or link colours.

## Typography

**Display Font:** Archivo, width axis (with Helvetica Neue, Arial)
**Body Font:** Source Serif 4, optical-size axis, roman and italic (with Georgia)
**Label/Mono Font:** Archivo for labels; system monospace for code and script output

**Character:** A wide, heavy grotesk for the masthead and spines against a calm text serif for reading. The grotesk is pushed wide through `font-stretch` (108% to 118%) as it grows. The serif is never stretched.

### Hierarchy
- **Display** (800, `clamp(2rem, 4.4vw, 3.25rem)`, 1, width 118%): the Job name in the Job page masthead.
- **Headline** (800, `clamp(1.75rem, 3.6vw, 2.75rem)`, 1, width 112%): the Dashboard masthead and the sign-in gate title.
- **Spine** (700, `clamp(1.4rem, 2.6vw, 2rem)`, 1.1, width 108%): Job names on tall trouble spines. Compact healthy spines drop to 600 at 0.975rem.
- **Title** (Source Serif 4 600, `clamp(1.5rem, 2.6vw, 2rem)`, 1.2): the issue title above the report.
- **Body** (Source Serif 4 400, 1.125rem, 1.65; 1.0625rem under 820px): report text, measure 42rem (about 74 characters as rendered). Old-style proportional figures. Report headings switch to Archivo (h1 1.6rem 800, h2 1.35rem 700 with a rule above, h3 1.125rem, h4 1rem dim).
- **Body UI** (Archivo 400, 0.875rem): metadata, menus, back links, counts. Tabular figures.
- **Label** (Archivo 700, 0.75rem, 0.08em, uppercase): status words, the back-issue heading (0.8125rem), table heads (0.06em), and button text (600, 0.8125rem, 0.04em).
- **Mono** (system monospace 400, 0.875rem, 1.6): script output and code blocks; inline code at 0.84em.

### Named Rules
**The Two Voices Rule.** Archivo for what is scanned, Source Serif 4 for what is read. Tables inside a report are data, so they use Archivo at 0.9375rem.

**The Figure Rule.** Times, durations and counts use tabular figures everywhere outside report prose. Report prose uses old-style figures.

## Layout

A single centred column per surface on the cloth, framed by a fluid gutter (`spacing.gutter`) and a top pad of `clamp(20px, 4vw, 48px)`. The Dashboard caps at 1180px; the Job page at 1240px, split into the report column and a 300px back-issue column with a `clamp(24px, 4vw, 64px)` gap. Inside the report column every child centres at 42rem; empty and error states centre at 68ch.

The Dashboard reads top to bottom: masthead over a rule, the trouble shelf of tall spines (each separated by a rule), then one bordered row of compact healthy spines and an "N healthy" count. Spacing is generous between bands (40 to 64px) and tight inside rows (6 to 22px).

At 820px and below: the Job menu becomes a single horizontal scroll strip of spines bleeding to the screen edge with scroll snap; the back-issue column becomes a right-hand drawer (`min(86vw, 360px)`) over a cloth scrim; tall spines stack their metadata under the title; healthy spines go full width, one per line.

## Elevation & Depth

The room is flat. Depth comes from tone: Deep Cloth reads as sunk (plates, current tab, selected issue), Lifted Cloth as a passing hover wash. Hairlines do the rest. The only cast shadow belongs to the mobile drawer, which sits physically over the page.

### Shadow Vocabulary
- **Drawer cast** (`box-shadow: -12px 0 32px oklch(0.1 0.02 162 / 0.6)`): the mobile back-issue drawer only.
- **Inset marks** (`inset 0 -2px 0 bone` on the current Job tab; `inset 0 0 0 1px rule` on the selected back issue): borders drawn without shifting layout. They are state marks, not elevation.

### Named Rules
**The Flat Cloth Rule.** Surfaces never lift at rest. A cast shadow means the element is truly above the page (a drawer), nothing else.

## Shapes

Square everything (`rounded.none`). Form comes from lines: 1px rules for structure, a 3px double rule only under the Job page masthead, a 1px left rule on blockquotes, square list bullets in reports. The recurring silhouette is the notch, a narrow upright bar: 7px wide and 1.15em tall inline, stretched to the full spine height (14px wide, 10px on mobile) on the trouble shelf.

### Named Rules
**The Square Corner Rule.** No radius on any room element. Buttons, plates, tabs and the drawer all have hard corners.

**The Hairline Rule.** Group with rules, not boxes. A list of things is items between 1px lines, never a grid of filled or bordered cards.

## Components

### The Notch (signature)
One mark, three forms, used on the rack, the Job menu, the back-issue stack and the post meta line.
- **Fail:** solid Oxblood bar with an inset 1px Oxblood Ink edge.
- **Warning:** hollow bar with a 2px Brass border.
- **Success:** a 1px Slate line, centred in the same footprint so text stays aligned.
- **Accessibility:** decorative next to a visible status word; labelled with the status (`role="img"`) where it stands alone, as in back issues.

### Buttons
- **Shape:** square corners (0px), 1px border.
- **Primary:** Bone fill and border, Deep Cloth text, uppercase label type, padding 0.7em 1.1em. Used for decisive actions (Sign in, Full log).
- **Hover / Focus:** fill and border turn Brass over 0.2s; focus is the room's 2px Brass ring.
- **Quiet:** transparent with a Cloth Rule border and Bone text; hover turns text and border Brass. Used for Sign out, Back issues, Close, Load more.

### Links
- **Style:** Bone text, 1px underline in Cloth Rule, offset 4px (3px and Dim Bone inside reports). Hover turns text and underline Brass.

### Spines (Dashboard)
- **Tall (trouble):** a three-column row: notch, name over issue title (serif, Dim Bone, 70ch max), and right-aligned meta (status word, time, Stale). Rule below. Hover washes Lifted Cloth and turns the name Brass.
- **Compact (healthy):** inline name and time in Dim Bone between vertical rules, status word hidden. Hover brings ink to Bone over Lifted Cloth.
- **Stale:** the name fades to 60% opacity, the time is struck through, and a Bone "Stale" label is added.

### Job Menu
- **Style:** a row of spines separated by left rules, Body UI at 500 in Dim Bone with each Job's notch.
- **Current:** Deep Cloth, Bone, 700, with a 2px Bone underline drawn inset.
- **Mobile:** one horizontal scroll strip, no scrollbar, snap to items.

### Back-Issue Stack
- **Style:** a heading in label type over a rule; each issue is notch, time (0.75rem) and a two-line clamped serif title, divided by Soft Rules.
- **Selected:** Deep Cloth with an inset 1px rule; time goes Bone and title goes 600.

### The Plate (code and script output)
- **Style:** Deep Cloth, 1px Cloth Rule border, square, padding 20px 22px, monospace 0.875rem/1.6, wrapping long lines rather than scrolling.

## Do's and Don'ts

### Do:
- **Do** show every status with the notch's form as well as its pigment: solid fail, outlined warning, hairline success.
- **Do** let healthy Jobs recede: Dim Bone ink, hairline notch, compact row. Only fail, warning and Stale get tall spines.
- **Do** set reports in Source Serif 4 at 1.125rem/1.65 with a 42rem measure, and style tables, code and blockquotes fully.
- **Do** use Brass for every hover and focus state, with 0.2s colour transitions, and drop transitions under `prefers-reduced-motion`.
- **Do** separate items with 1px Cloth Rules and keep every corner square.

### Don't:
- **Don't** enclose Jobs in same-size status cards with a coloured left border; status lives in the notch on an unboxed spine.
- **Don't** add texture, paper grain, gradients or ornament to the cloth.
- **Don't** round corners or lift resting surfaces with shadows; the drawer is the only cast shadow.
- **Don't** use Oxblood or Slate for links, hover or focus.
- **Don't** apply room styles outside `.room`; `/admin` keeps FireCMS styling.
