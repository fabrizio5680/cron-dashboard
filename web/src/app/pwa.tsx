"use client";
import { useEffect, useState } from "react";
import { Serwist } from "@serwist/window";
import { formatRunTime } from "./dates";

const SYNC_KEY = "hermes:lastOnline";

// Registers the service worker (blog pages only; /admin stays network-only), shows the Offline banner and the update toast.
export function Pwa() {
  const [online, setOnline] = useState(true);
  const [lastOnline, setLastOnline] = useState<string | null>(null);
  const [update, setUpdate] = useState<Serwist | null>(null);

  useEffect(() => {
    // shortcut: "data from" = when this device was last online with the app open, not each query's fetch time.
    const sync = () => {
      setOnline(navigator.onLine);
      if (navigator.onLine) localStorage.setItem(SYNC_KEY, new Date().toISOString());
      setLastOnline(localStorage.getItem(SYNC_KEY));
    };
    sync();
    addEventListener("online", sync);
    addEventListener("offline", sync);
    return () => { removeEventListener("online", sync); removeEventListener("offline", sync); };
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production" || location.pathname.startsWith("/admin")) return;
    const sw = new Serwist("/sw.js", { scope: "/" });
    sw.addEventListener("waiting", () => setUpdate(sw));
    void sw.register();
  }, []);

  const reload = () => {
    update?.addEventListener("controlling", () => location.reload());
    update?.messageSkipWaiting();
  };

  if (typeof location !== "undefined" && location.pathname.startsWith("/admin")) return null;
  return (
    <>
      {!online && (
        <p role="status" className="obs-offline">
          Offline{lastOnline && <> · showing data from {formatRunTime(lastOnline)}</>}
        </p>
      )}
      {update && (
        <div role="status" className="obs-toast">
          Update available
          <button type="button" className="obs-button" onClick={reload}>Reload</button>
        </div>
      )}
    </>
  );
}
