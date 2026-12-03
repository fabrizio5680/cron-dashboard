import { useEffect, useRef, useState } from "react";
import { useGoogle, type LatLng, type Mode } from "../google/adapter";
import { useOnline } from "../online";
import type { Minutes } from "./ranking";

type Point = { id: string; position: LatLng };
// minutes: the latest result, kept while a new one is pending and after it fails, so the map never goes blank.
// retry: asks Google again after a failure (a failed run is not memoised).
// error is NEEDS_SIGNAL when offline with nothing for this run in session memory; it reruns by itself on the `online` event.
export const NEEDS_SIGNAL = "Travel times need signal";
export type MatrixState = { minutes: Minutes; pending: boolean; error?: string; retry: () => void };

// One Routes matrix (Stays × Places) for one mode. It reruns only when a position or the departure changes, and
// results are memoised for this session by mode, departure and positions, so returning to an earlier transit
// departure makes no new call. Never stored anywhere: Google's terms forbid caching travel times.
export function useMatrix(mode: Mode, stays: Point[], places: Point[], departure?: Date): MatrixState {
  const google = useGoogle();
  const memo = useRef(new Map<string, Promise<Minutes>>());
  const at = (ps: Point[]) => ps.map((p) => [p.id, p.position.lat, p.position.lng]);
  const key = JSON.stringify([mode, departure?.toISOString(), at(stays), at(places)]);
  const [result, setResult] = useState<{ key?: string; minutes: Minutes; error?: string }>({ minutes: {} });
  const [attempt, setAttempt] = useState(0);
  const online = useOnline();

  useEffect(() => {
    let live = true;
    let run = memo.current.get(key);
    // No minutes rather than another run's stale ones.
    if (!run && !online) return setResult({ key, minutes: {}, error: NEEDS_SIGNAL });
    if (!run) {
      run = !stays.length || !places.length
        ? Promise.resolve({})
        : google.computeMatrix(mode, stays.map((s) => s.position), places.map((p) => p.position), departure).then((rows) =>
            Object.fromEntries(stays.map((s, r) => [s.id, Object.fromEntries(places.map((p, c) => [p.id, rows[r][c]]))])),
          );
      memo.current.set(key, run);
      run.catch(() => memo.current.delete(key)); // a failed matrix is asked again next time
    }
    run.then(
      (minutes) => live && setResult({ key, minutes }),
      (e: Error) => live && setResult((old) => ({ key, minutes: old.minutes, error: e.message })),
    );
    return () => {
      live = false;
    };
    // `key` captures everything the effect reads; `attempt` reruns it on retry, `online` when signal comes back.
  }, [key, attempt, online]);

  const retry = () => {
    setResult((old) => ({ minutes: old.minutes })); // pending again until the new run answers
    setAttempt((n) => n + 1);
  };
  return { minutes: result.minutes, pending: result.key !== key, error: result.key === key ? result.error : undefined, retry };
}
