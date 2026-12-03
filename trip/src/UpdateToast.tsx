import { useRegisterSW } from "virtual:pwa-register/react";

// A new version is installed and waiting. It takes over only when the Member taps Reload, so a half-filled form is never lost.
export function UpdateToast() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();
  if (!needRefresh) return null;
  return (
    <p role="status" className="toast">
      Update available · <button className="link" onClick={() => updateServiceWorker(true)}>Reload</button>
    </p>
  );
}
