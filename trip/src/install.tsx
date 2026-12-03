import { useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

// Chromium's install prompt event; not in TypeScript's DOM types.
type InstallPromptEvent = Event & { prompt: () => Promise<unknown> };

export type InstallPath = "install" | "prompt" | "ios" | null;

// How "Install app" installs, in order: navigator.install(), the saved beforeinstallprompt, the iOS Share hint.
// null hides the item: already installed, or no way applies (e.g. Firefox desktop).
export function installPath(env: { install: boolean; deferred: boolean; iosSafari: boolean; standalone: boolean }): InstallPath {
  if (env.standalone) return null;
  if (env.install) return "install";
  if (env.deferred) return "prompt";
  return env.iosSafari ? "ios" : null;
}

// Running as the installed app (Home Screen), not in a browser tab.
export const isStandalone = () => matchMedia("(display-mode: standalone)").matches;

// iPadOS Safari reports a Mac user agent; touch tells it apart. Chrome, Firefox and Edge on iOS name themselves.
export const isIosSafari = (ua: string, touchPoints: number) =>
  (/iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) && !/CriOS|FxiOS|EdgiOS/.test(ua);

let deferredPrompt: InstallPromptEvent | null = null;
const promptListeners = new Set<() => void>();
const setDeferredPrompt = (e: InstallPromptEvent | null) => {
  deferredPrompt = e;
  promptListeners.forEach((f) => f());
};

// Called once at startup: the browser fires beforeinstallprompt early, before any Install item renders.
export function captureInstallPrompt() {
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    setDeferredPrompt(e as InstallPromptEvent);
  });
  addEventListener("appinstalled", () => setDeferredPrompt(null));
}

const subscribe = (f: () => void) => {
  promptListeners.add(f);
  return () => promptListeners.delete(f);
};

// "Install app", next to Sign out. className lets the Trips header style it as a text button.
export function InstallItem({ className }: { className?: string }) {
  const deferred = useSyncExternalStore(subscribe, () => deferredPrompt);
  const [hint, setHint] = useState(false);
  const nav = navigator as Navigator & { install?: () => Promise<unknown> };
  const path = installPath({
    install: typeof nav.install === "function",
    deferred: deferred !== null,
    iosSafari: isIosSafari(navigator.userAgent, navigator.maxTouchPoints),
    standalone: isStandalone(),
  });
  if (!path) return null;
  const onInstall = () => {
    if (path === "install") nav.install!().catch(() => {});
    // A prompt works once; the browser fires a fresh event if the Member dismisses it.
    else if (path === "prompt") deferred!.prompt().finally(() => setDeferredPrompt(null));
    else setHint(true);
  };
  return (
    <>
      <button className={className} onClick={onInstall}>Install app</button>
      {/* Portalled so the Trip menu's button styles don't reach it. */}
      {hint &&
        createPortal(
          <div role="dialog" aria-label="Install app" className="toast">
            Tap Share, then Add to Home Screen · <button className="link" onClick={() => setHint(false)}>OK</button>
          </div>,
          document.body,
        )}
    </>
  );
}
