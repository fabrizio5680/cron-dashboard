import type { LatLng } from "../google/adapter";

// Google's terms let a Google-sourced position be stored for 30 days. The refresh starts at 25, leaving 5 days of slack.
const DAY = 86400_000;
const DUE = 25 * DAY;
const EXPIRED = 30 * DAY;

// The position fields Places and Stays share. positionFetchedAt is a Date here (readChild converts it).
export type Positioned = { positionSource: "google" | "member"; position?: LatLng; positionFetchedAt?: Date };

// fresh: show it. due: show it and refresh it. expired: hide the pin and refresh it. skip: a Member's own position, or none.
export type Freshness = "fresh" | "due" | "expired" | "skip";

export function freshness({ positionSource, position, positionFetchedAt }: Positioned, now: Date): Freshness {
  if (positionSource !== "google" || !position) return "skip";
  // Unknown age can't be shown as within 30 days.
  if (!positionFetchedAt) return "expired";
  const age = now.getTime() - positionFetchedAt.getTime();
  return age > EXPIRED ? "expired" : age > DUE ? "due" : "fresh";
}
