---
name: Cron Dashboard
description: An observatory night log for the owner's Hermes cron Runs.
colors:
  ground: "#0b1020"
  plate: "#10172b"
  seam: "#1e2740"
  seam-hi: "#2c3756"
  chalk: "#e8e6df"
  chalk-2: "#a9adb8"
  chalk-3: "#7c8296"
  report: "#dcdad2"
  red: "#e0533f"
  amber: "#e9a23b"
  torch: "#ff6b4a"
typography:
  ui:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "14px"
    lineHeight: 1.45
  label:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "11px"
    letterSpacing: "0.08em"
    textTransform: "uppercase"
  report:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "17px"
    lineHeight: 1.65
    maxWidth: "68ch"
  report-title:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.01em"
---

# Cron Dashboard: observatory night log

Source of truth: `web/src/app/globals.css` (scoped to `.obs`, so `/admin` keeps FireCMS styling), `web/src/app/marks.tsx`, `web/src/app/page.tsx`, `web/src/app/job/page.tsx`. Approved reference: `.scratch/blog-redesign/mock-observatory.html`.

## World

A night log at an observatory. Near-black navy ground, chalk ink, a red-flashlight torch used only for selection and annotation (today's tick, the current Job, the selected log entry, focus rings, text selection, link hover). Hairline seams, no shadows, no cards, no stars or decoration.

## Marks (status by size and form, readable in greyscale)

| Kind | Mark |
|---|---|
| fail | 15px ring, 2.5px red |
| warning | 11px ring, 2px amber |
| success | 5px chalk dot |
| stale | 9px dashed chalk-3 ring |
| none (no run) | 3px seam-hi point |

`<Mark kind label?>` renders them; `label` gives `role="img"` with the kind as its name.

## Dashboard (Operate)

A 7-day chart. Columns: Job (260px), seven days on a seam baseline (today last, torch tick label), Latest (220px, right-aligned mono time). Each day shows the worst Run that day (`recentPosts`, one query per Job); a Stale Job shows the dashed ring on today. Groups: "Needs attention · N" (fail, warning, Stale; 84px rows, 18px name, status note, serif latest title) then "Healthy · N" (46px rows, time only). Stale rows fade to chalk-3 and strike the date. Legend below. Mobile (≤760px): axis hidden, name and time on one line, the marks strip beneath.

## Job page (Read)

Top bar, then a horizontal Job strip (mark + name, current = torch underline). Desk: 320px ruled log on the left (mark, mono time, serif title; selected = plate fill + 2px torch inset; "Load more" outlined button), open entry on the right: mono strip (mark + STATUS, time, duration) over a hairline, then the report at 68ch in Source Serif 4 with Geist headings, mono uppercase table heads, plate `<pre>`/code. "Full log" is an outlined mono button. Mobile: log moves into a right drawer behind a "Log" button, with scrim and Close.

## States

Loading and empty ("No posts yet.") are mono chalk-2 notes; errors and not-found are mono red. The sign-in gate is the bar title plus one outlined button.
