# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
One user: the owner, who runs a set of scheduled Hermes cron Jobs (LLM agent prompts and a few scripts). Mixed use: a quick health glance on the Dashboard, then sometimes reading a full report, on desktop or phone.

## Product Purpose
A private dashboard of every Hermes cron Run. It shows whether each Job is healthy and lets the owner read each Run's output as a readable report. Success: one glance says what failed or went Stale, and any report is a click away and pleasant to read.

## Positioning
A personal, owner-only window onto the owner's own agents' output: half status board, half reading room. Not a multi-tenant monitoring product.

## Operating Context
- Jobs post automatically after each Run; the owner never writes content here, only reads it (and can retitle a Post in `/admin`).
- Agent Jobs produce markdown reports (research digests, top-10 lists, radars); script Jobs produce plain log text.
- Some outputs are large; very large ones carry a link to the full log.
- New Jobs appear on their own after their first Run.

## Capabilities and Constraints
- Terms: Job, Run, Post, Status (`success` / `warning` / `fail`), Registry, Dashboard, Stale (see `GLOSSARY.md`).
- Behind the owner's Google sign-in; nobody else sees it.
- Static-export Next.js on Firebase Hosting; FireCMS powers `/admin`.
- Routes: `/` Dashboard, `/job/?j=<slug>&p=<timestamp>` Job page, `/admin`.

## Brand Commitments
- Dark mode (owner requirement).

## Evidence on Hand
Real Posts from 6 live Jobs in Firestore. No logo or brand assets exist.

## Product Principles
1. Status first: failure and staleness must be visible without reading.
2. Reports are for reading: output gets real typographic care.
3. Zero upkeep: nothing needs manual setup when Jobs change.
4. Private and quiet: no marketing, no chrome beyond what the owner uses.
