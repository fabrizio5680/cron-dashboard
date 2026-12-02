import { useEffect, useState } from "react";
import type { LatLng } from "./google/adapter";

// "My location": the device's own position, measured from like a Stay. Read from the browser and never stored; only
// whether it is on is remembered, on this device.
export const HERE_KEY = "trip-map:here";
export const HERE_ID = "here";
// Google is asked for new minutes only once the device has moved this far, to spare the Routes quota.
export const MOVE_METRES = 150;

// Metres between two points on the earth's surface (haversine).
export function metres(a: LatLng, b: LatLng) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

// The kept position moves only when a new fix is at least MOVE_METRES from it.
export const nextHere = (kept: LatLng | undefined, fix: LatLng) => (kept && metres(kept, fix) < MOVE_METRES ? kept : fix);

// On at the last visit: resumes only where the browser already allows the location, so opening the app never prompts.
export async function resumeHere() {
  if (localStorage.getItem(HERE_KEY) !== "on") return false;
  const status = await navigator.permissions?.query({ name: "geolocation" }).catch(() => undefined);
  return status?.state === "granted";
}

// Places within this straight-line distance of you (about a 15-minute walk) are framed with you on the first fix.
export const NEAR_METRES = 1200;

// Watches the device's position while `on`.
export function useHere(on: boolean) {
  // denied: the site may not read the location, so My location turns off; other errors pass while the watch goes on.
  const [state, setState] = useState<{ at?: LatLng; error?: string; denied?: boolean }>({});
  useEffect(() => {
    setState({});
    if (!on) return;
    if (!navigator.geolocation) return setState({ error: "This browser can't share its location.", denied: true });
    const watch = navigator.geolocation.watchPosition(
      (p) => setState((s) => {
        const at = nextHere(s.at, { lat: p.coords.latitude, lng: p.coords.longitude });
        return at === s.at && !s.error ? s : { at };
      }),
      (e) =>
        setState((s) =>
          e.code === e.PERMISSION_DENIED
            ? { error: "Location is blocked for this site. Allow it in the browser's site settings, then try again.", denied: true }
            : { ...s, error: "Your location isn't available right now. Still trying." },
        ),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [on]);
  return state;
}
