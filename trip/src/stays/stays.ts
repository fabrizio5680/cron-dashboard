import type { Authorship } from "../editFooter";
import type { LatLng } from "../google/adapter";

export type Precision = "exact" | "approximate";

// Only Member-typed text, what the link itself says, and Google's place ID and position (same fields as a Place).
// The source is never stored: parseStayLink(link) derives it when shown.
export type Stay = Authorship & {
  id: string;
  name: string;
  note?: string;
  link?: string;
  checkIn?: string; // 'YYYY-MM-DD'
  checkOut?: string;
  guests?: number;
  totalPriceCents?: number;
  precision: Precision;
  booked?: boolean;
  googlePlaceId?: string;
  position?: LatLng;
  positionSource: "google" | "member";
  positionFetchedAt?: Date;
  // A locked pin can't be dragged or moved until a Member unlocks it. Stored as true, or absent when unlocked.
  locked?: boolean;
  // Not stored: an edit on this device the server hasn't confirmed (readChild).
  pending?: boolean;
};

export type StayLink = { source: string | null; checkIn?: string; checkOut?: string; guests?: number; precision: Precision };

// The query params each site puts in a listing URL. Short share links carry none of them.
const SITES = [
  { source: "Booking.com", host: /(^|\.)booking\.com$/, checkIn: "checkin", checkOut: "checkout", guests: "group_adults", precision: "exact" },
  { source: "Airbnb", host: /(^|\.)airbnb\.(com?\.)?[a-z]{2,3}$/, checkIn: "check_in", checkOut: "check_out", guests: "adults", precision: "approximate" },
] as const;

// The date must round-trip, so 2027-02-30 is dropped rather than rolled over to March.
const roundTrips = (v: string) => {
  const t = Date.parse(`${v}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().startsWith(v);
};
const date = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) && roundTrips(v) ? v : undefined);
const count = (v: string | null) => (v && /^[1-9]\d*$/.test(v) ? Number(v) : undefined);

// Reads a pasted link offline: it never fetches the listing (both sites' terms forbid it).
// Airbnb shows a general area before booking, so its Stays start approximate; everything else starts exact.
export function parseStayLink(link: string): StayLink {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return { source: null, precision: "exact" };
  }
  const host = url.hostname.toLowerCase();
  const site = SITES.find((s) => s.host.test(host));
  if (!site) return { source: host.replace(/^www\./, ""), precision: "exact" };
  const q = url.searchParams;
  const found = { checkIn: date(q.get(site.checkIn)), checkOut: date(q.get(site.checkOut)), guests: count(q.get(site.guests)) };
  return {
    source: site.source,
    ...Object.fromEntries(Object.entries(found).filter(([, v]) => v !== undefined)),
    precision: site.precision,
  };
}

export const nights = (checkIn: string, checkOut: string) => Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86400000);

export function perNightCents(totalPriceCents: number | undefined, checkIn: string | undefined, checkOut: string | undefined) {
  if (totalPriceCents === undefined || !checkIn || !checkOut) return null;
  const n = nights(checkIn, checkOut);
  return n > 0 ? Math.round(totalPriceCents / n) : null;
}

const EUR = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const WHOLE_EUR = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
// "€600", "€149.50": cents only when there are some.
export const euros = (cents: number) => (cents % 100 ? EUR : WHOLE_EUR).format(cents / 100);

// Munich deep blue: Stays are the one dark pin, so they never read as an Interest.
export const STAY_BLUE = "#0b5fa5";
// The outline of a not-booked Stay's hollow pin once any Stay is booked.
export const STAY_GREY = "#5f6368";

// Each site's own map search around a point, for the Trip's dates, where its prices per night show. The Member opens
// them; nothing is fetched here (neither site offers a search API we can use). Airbnb's box is about 2 km across.
export function staySearchLinks(at: LatLng, dates: { startDate: string; endDate: string }) {
  const dLat = 0.009;
  const dLng = dLat / Math.cos((at.lat * Math.PI) / 180);
  const q = (params: Record<string, string | number>) => new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  return {
    booking: `https://www.booking.com/searchresults.html?${q({
      latitude: at.lat, longitude: at.lng, checkin: dates.startDate, checkout: dates.endDate, order: "distance_from_search",
    })}`,
    airbnb: `https://www.airbnb.com/s/homes?${q({
      ne_lat: (at.lat + dLat).toFixed(5), ne_lng: (at.lng + dLng).toFixed(5), sw_lat: (at.lat - dLat).toFixed(5), sw_lng: (at.lng - dLng).toFixed(5),
      search_by_map: "true", checkin: dates.startDate, checkout: dates.endDate,
    })}`,
  };
}
