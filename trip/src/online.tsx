import { useSyncExternalStore } from "react";

// Whether the device has signal: the Offline banner, the disabled actions, the map retry and the position refresh read it.
// shortcut: navigator.onLine says the network link is up, not that Firestore is reachable; upgrade to Firestore snapshot
// `fromCache` metadata if captive portals mislead it.
export const isOnline = () => navigator.onLine;

const subscribe = (changed: () => void) => {
  addEventListener("online", changed);
  addEventListener("offline", changed);
  return () => {
    removeEventListener("online", changed);
    removeEventListener("offline", changed);
  };
};

// Re-renders when signal comes or goes.
export const useOnline = () => useSyncExternalStore(subscribe, isOnline);

// The quiet banner shown while there is no signal.
export function OfflineBanner() {
  return useOnline() ? null : <p role="status" className="offline-banner">Offline</p>;
}
