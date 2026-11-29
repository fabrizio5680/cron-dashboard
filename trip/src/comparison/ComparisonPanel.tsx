import type { Mode } from "../google/adapter";
import { euros, parseStayLink, perNightCents, type Stay } from "../stays/stays";
import type { Minutes, StayGroups, StayScore } from "./ranking";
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

// Mode chips, the Stay list, and Google's required beta warning for walking and cycling.
// Once any Stay is booked, the booked ones come first and the ranked rest fold into a collapsed, dimmed "Not booked (n)".
export function ComparisonPanel({ mode, onMode, groups, visibleCount, selectedId, onSelect, matrix }: {
  mode: Mode;
  onMode: (m: Mode) => void;
  groups: StayGroups<Stay>;
  visibleCount: number;
  selectedId?: string;
  onSelect: (stayId: string) => void;
  matrix: MatrixState;
}) {
  const share = (n: number) => `${visibleCount ? (100 * n) / visibleCount : 0}%`;
  const list = (scores: StayScore<Stay>[]) => (
    <ol className="stay-list" aria-busy={matrix.pending}>
      {scores.map(({ stay, near, median, buckets }) => (
        <li key={stay.id}>
          <button className="stay-row" aria-pressed={stay.id === selectedId} onClick={() => onSelect(stay.id)}>
            <strong>{stay.name}</strong>
            {stay.booked && <small className="booked">✓ Booked</small>}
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
  );
  return (
    <section className="comparison" aria-label="Compare Stays">
      <div className="chips" aria-label="Travel mode">
        {MODES.map((m) => (
          <button key={m.mode} className="chip mode" aria-pressed={m.mode === mode} onClick={() => onMode(m.mode)}>
            {m.label}
          </button>
        ))}
      </div>
      {matrix.error && <p role="alert">Travel times failed: {matrix.error}</p>}
      {!groups.booked.length ? list(groups.notBooked) : (
        <>
          {list(groups.booked)}
          {groups.notBooked.length > 0 && (
            <details className="not-booked">
              <summary>Not booked ({groups.notBooked.length})</summary>
              {list(groups.notBooked)}
            </details>
          )}
        </>
      )}
      <footer>
        <small className="warning">Walking and cycling routes are in beta and may be missing sidewalks or bike paths.</small>
      </footer>
    </section>
  );
}

// The Place card's minutes from every Stay in all three modes, in panel order (booked first), with the selected Stay
// highlighted and, once any Stay is booked, the unbooked ones greyed.
export function MinutesTable({ placeId, stays, matrices, selectedId }: {
  placeId: string;
  stays: Stay[];
  matrices: Record<Mode, MatrixState>;
  selectedId?: string;
}) {
  if (!stays.length) return null;
  const anyBooked = stays.some((s) => s.booked);
  const rowClass = (s: Stay) => [s.id === selectedId && "selected", anyBooked && !s.booked && "unbooked"].filter(Boolean).join(" ") || undefined;
  return (
    <table className="minutes">
      <thead>
        <tr>
          <th scope="col">Stay</th>
          {MODES.map((m) => <th key={m.mode} scope="col">{m.label}</th>)}
        </tr>
      </thead>
      <tbody>
        {stays.map((s) => (
          <tr key={s.id} className={rowClass(s)} aria-current={s.id === selectedId || undefined}>
            <th scope="row">{s.name}</th>
            {MODES.map((m) => <td key={m.mode}>{minutesText(minutesOf(matrices[m.mode].minutes, s.id, placeId))}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
