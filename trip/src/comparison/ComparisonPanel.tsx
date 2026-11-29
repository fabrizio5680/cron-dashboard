import { useState } from "react";
import type { Mode } from "../google/adapter";
import { euros, parseStayLink, perNightCents, type Stay } from "../stays/stays";
import { departureText, WEEKDAYS, type Departure } from "./departure";
import type { Minutes, StayScore } from "./ranking";
import type { MatrixState } from "./useMatrix";

export const MODES: { mode: Mode; label: string }[] = [
  { mode: "WALK", label: "🚶 Walk" },
  { mode: "BICYCLE", label: "🚲 Cycle" },
  { mode: "TRANSIT", label: "🚆 Transit" },
];

// 12′ for minutes, — for no route, nothing while not computed yet.
export const minutesText = (m: number | null | undefined) => (m === undefined ? "" : m === null ? "—" : `${m}′`);
export const minutesOf = (minutes: Minutes, stayId: string, placeId: string) => minutes[stayId]?.[placeId];

function price(stay: Stay) {
  const night = perNightCents(stay.totalPriceCents, stay.checkIn, stay.checkOut);
  if (night !== null) return `${euros(night)} a night`;
  return stay.totalPriceCents !== undefined ? `${euros(stay.totalPriceCents)} total` : null;
}

// Mode chips, the ranked Stay list, and Google's required beta warning for walking and cycling.
// Every 15 minutes of the day, 'HH:MM'.
const TIMES = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`);
const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

// Picks the transit departure. Changes stay in a draft until Done, so only closing it starts a new transit matrix.
// departure: the saved choice, null for the Trip's default (`fallback`).
function DeparturePicker({ departure, fallback, onDone }: {
  departure: Departure | null;
  fallback: Departure;
  onDone: (d: Departure | null) => void;
}) {
  const [draft, setDraft] = useState(departure);
  const shown = draft ?? fallback;
  return (
    <div className="picker" role="dialog" aria-label="Transit departure">
      <div className="chips" aria-label="Weekday">
        {MONDAY_FIRST.map((day) => (
          <button key={day} className="chip" aria-pressed={day === shown.weekday} onClick={() => setDraft({ ...shown, weekday: day })}>
            {WEEKDAYS[day]}
          </button>
        ))}
      </div>
      <label>
        Time{" "}
        <select value={shown.time} onChange={(e) => setDraft({ ...shown, time: e.target.value })}>
          {TIMES.map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>{" "}
      <button onClick={() => setDraft(null)}>Reset to default</button> <button onClick={() => onDone(draft)}>Done</button>
    </div>
  );
}

export function ComparisonPanel({ mode, onMode, scores, visibleCount, selectedId, onSelect, matrix, departure, fallback, onDeparture }: {
  mode: Mode;
  onMode: (m: Mode) => void;
  scores: StayScore<Stay>[];
  visibleCount: number;
  selectedId?: string;
  onSelect: (stayId: string) => void;
  matrix: MatrixState;
  departure: Departure | null;
  fallback: Departure;
  onDeparture: (d: Departure | null) => void;
}) {
  const [picking, setPicking] = useState(false);
  const share = (n: number) => `${visibleCount ? (100 * n) / visibleCount : 0}%`;
  return (
    <section className="comparison" aria-label="Compare Stays">
      <div className="chips" aria-label="Travel mode">
        {MODES.map((m) => {
          const transit = m.mode === "TRANSIT" && mode === "TRANSIT";
          return (
            <button key={m.mode} className="chip mode" aria-pressed={m.mode === mode} aria-expanded={transit ? picking : undefined}
              onClick={() => (transit ? setPicking(!picking) : onMode(m.mode))}>
              {transit ? `${m.label} · ${departureText(departure ?? fallback)} ▾` : m.label}
            </button>
          );
        })}
      </div>
      {picking && mode === "TRANSIT" && (
        <DeparturePicker departure={departure} fallback={fallback} onDone={(d) => {
          setPicking(false);
          onDeparture(d);
        }} />
      )}
      {matrix.pending && <span className="spinner" role="status" aria-label="Updating travel times" />}
      {matrix.error && (
        <p role="alert">
          {mode === "TRANSIT" ? "Transit" : "Travel"} times failed, <button className="link" onClick={matrix.retry}>retry</button>{" "}
          <small>{matrix.error}</small>
        </p>
      )}
      <ol className="stay-list" aria-busy={matrix.pending}>
        {scores.map(({ stay, near, median, buckets }) => (
          <li key={stay.id}>
            <button className="stay-row" aria-pressed={stay.id === selectedId} onClick={() => onSelect(stay.id)}>
              <strong>{stay.name}</strong>
              <small>
                {[parseStayLink(stay.link ?? "").source, price(stay), stay.precision === "approximate" && "approx. location"].filter(Boolean).join(" · ")}
              </small>
              <small>
                {near} of {visibleCount} within 15′{median !== null && ` · median ${Math.round(median)}′`}
              </small>
              <span className="bar" role="img" aria-label={`${buckets[0]} within 10′, ${buckets[1]} within 20′, ${buckets[2]} within 30′`}>
                {buckets.map((n, i) => <span key={i} style={{ width: share(n) }} />)}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <footer>
        <small className="warning">Walking and cycling routes are in beta and may be missing sidewalks or bike paths.</small>
      </footer>
    </section>
  );
}

// The Place card's minutes from every Stay in all three modes, in ranking order, with the selected Stay highlighted.
export function MinutesTable({ placeId, stays, matrices, selectedId, departure }: {
  placeId: string;
  stays: Stay[];
  matrices: Record<Mode, MatrixState>;
  selectedId?: string;
  departure: string; // "Sat 20:00", the departure the transit minutes are for
}) {
  if (!stays.length) return null;
  return (
    <table className="minutes">
      <thead>
        <tr>
          <th scope="col">Stay</th>
          {MODES.map((m) => <th key={m.mode} scope="col">{m.mode === "TRANSIT" ? `${m.label} · ${departure}` : m.label}</th>)}
        </tr>
      </thead>
      <tbody>
        {stays.map((s) => (
          <tr key={s.id} className={s.id === selectedId ? "selected" : undefined} aria-current={s.id === selectedId || undefined}>
            <th scope="row">{s.name}</th>
            {MODES.map((m) => <td key={m.mode}>{minutesText(minutesOf(matrices[m.mode].minutes, s.id, placeId))}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
