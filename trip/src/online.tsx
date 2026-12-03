import { useSyncExternalStore, type ComponentProps } from "react";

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

// A button for something that needs signal (creating, deleting, Members, Trip settings, Google lookups). Offline it is
// disabled and says so after its own text, so a menu of them still says which is which.
export function SignalButton({ disabled, children, "aria-label": label, ...props }: ComponentProps<"button">) {
  const online = useOnline();
  return (
    <button {...props} disabled={disabled || !online} aria-label={label && (online ? label : `${label}: Needs signal`)}>
      {children}
      {!online && <small className="needs-signal"> Needs signal</small>}
    </button>
  );
}
