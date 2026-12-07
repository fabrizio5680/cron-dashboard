import { useState } from "react";
import type { Mode } from "../google/adapter";
import { euros, parseStayLink, perNightCents, type Stay } from "../stays/stays";
import { departureText, WEEKDAYS, type Departure } from "./departure";
import type { Minutes, StayGroups, StayScore } from "./ranking";
import type { MatrixState } from "./useMatrix";

const NEEDS_SIGNAL = "Travel times need signal";
import { HERE_ID } from "../here";
import { Mark } from "../interests/pictogram";

export const MODES: { mode: Mode; label: string; pictogram: string }[] = [
  { mode: "WALK", label: "Walk", pictogram: "walk" },
  { mode: "BICYCLE", label: "Cycle", pictogram: "bike" },
  { mode: "TRANSIT", label: "Transit", pictogram: "tram" },
];

// A travel mode as its drawn Pictogram and its name.
export const ModeName = ({ mode }: { mode: Mode }) => {
  const m = MODES.find((x) => x.mode === mode)!;
  return <><Mark glyph="" pictogram={m.pictogram} />{m.label}</>;
};

// 12′ for minutes, — for no route, nothing while not computed yet.
export const minutesText = (m: number | null | undefined) => (m === undefined ? "" : m === null ? "—" : `${m}′`);
// Screen readers say ′ as "prime": the text is shown as is and read as words.
const spoken = (t: string) => t.replace(/(\d+(?:–\d+)?)′/g, "$1 minutes").replace(/^—$/, "no route");
export const Min = ({ text }: { text: string }) => (
  <span role="img" aria-label={spoken(text)}>
    {text}
  </span>
);
export const minutesOf = (minutes: Minutes, stayId: string, placeId: string) => minutes[stayId]?.[placeId];

function price(stay: Stay) {
  const night = perNightCents(stay.totalPriceCents, stay.checkIn, stay.checkOut);
  if (night !== null) return `${euros(night)} a night`;
  return stay.totalPriceCents !== undefined ? `${euros(stay.totalPriceCents)} total` : null;
}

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

// Mode chips, the Stay list, and Google's required beta warning for walking and cycling.
// Once any Stay is booked, the booked ones come first and the ranked rest fold into a collapsed, dimmed "Not booked (n)".
// openId: the Stay whose card is open, highlighted.
export function ComparisonPanel({ here, mode, onMode, groups, visibleCount, selectedId, openId, onSelect, matrix, departure, fallback, fallsBack, onDeparture }: {
  here?: StayScore<Stay>; // your location, always the first row and never ranked with the Stays
  mode: Mode;
  onMode: (m: Mode) => void;
  groups: StayGroups<Stay>;
  visibleCount: number;
  selectedId?: string;
  openId?: string;
  onSelect: (stayId: string) => void;
  matrix: MatrixState;
  departure: Departure | null;
  fallback: Departure;
  fallsBack: boolean; // the start date is past Google's transit window, so the departure is counted from today
  onDeparture: (d: Departure | null) => void;
}) {
  const [picking, setPicking] = useState(false);
  const [showRest, setShowRest] = useState(false);
  const share = (n: number) => `${visibleCount ? (100 * n) / visibleCount : 0}%`;
  const when = departureText(departure ?? fallback);
  // The best placed Stay of all, booked or not, by the same ranking; tagged only when it has a Place within 15′.
  const all = [...groups.booked, ...groups.notBooked];
  const best = all.length > 1 ? [...all].sort((a, b) => b.near - a.near || (a.median ?? 1e9) - (b.median ?? 1e9))[0] : undefined;
  // Three cases that are not a badly placed Stay: no time came back at all (the request failed, e.g. Google's quota);
  // Google answered but has no route to any shown Place; or some times are missing, so the score is partial.
  const settled = visibleCount > 0 && !matrix.pending;
  const unavailable = (s: StayScore<Stay>) => settled && s.missing === visibleCount;
  const noTimes = (s: StayScore<Stay>) => settled && s.median === null && s.missing === 0;
  const list = (scores: StayScore<Stay>[]) => (
    <ol className="stay-list" aria-busy={matrix.pending}>
      {scores.map((s) => { const { stay, near, median, buckets, missing } = s; return (
        <li key={stay.id}>
          <button className={stay.id === HERE_ID ? "stay-row here-row" : "stay-row"} aria-pressed={stay.id === selectedId} aria-current={stay.id === openId || undefined} onClick={() => onSelect(stay.id)}>
            {stay.id !== HERE_ID && (
              <span className="stay-tile">
                <Mark glyph="" pictogram={stay.booked ? "bed-check" : "bed"} />
              </span>
            )}
            <span className="stay-name">
              <strong>{stay.name}</strong>
              {stay.booked && <small className="booked">Booked</small>}
              {stay.pending && <small className="unsynced">not synced</small>}
              {best?.stay.id === stay.id && best.near > 0 && <small className="best">Best placed</small>}
            </span>
            {unavailable(s) ? (
              <span className="no-times">Times unavailable right now</span>
            ) : noTimes(s) ? (
              <span className="no-times">No {mode === "TRANSIT" ? `transit times for ${when}` : `${mode === "WALK" ? "walking" : "cycling"} times`} from Google</span>
            ) : (
              <span className="score">
                <b>{near}</b> of {visibleCount} within <Min text="15′" />{median !== null && <> · median <Min text={`${Math.round(median)}′`} /></>}
                <span className="sr-only">, {buckets[1]} at 15–30 minutes</span>
                {settled && missing > 0 && <span className="partial"> · {missing} without times</span>}
              </span>
            )}
            {/* The bar repeats the score in a picture; its 15–30′ count is read from the score above. */}
            <span className="bar" aria-hidden>
              {buckets.map((n, i) => <span key={i} style={{ width: share(n) }} />)}
            </span>
            <small>
              {[parseStayLink(stay.link ?? "").source, price(stay), stay.precision === "approximate" && "approx. location"].filter(Boolean).join(" · ")}
            </small>
          </button>
        </li>
      ); })}
    </ol>
  );
  const topNotBooked = groups.notBooked[0];
  return (
    <section className="comparison" aria-label="Compare Stays">
      <div className="chips mode-chips" aria-label="Travel mode">
        {MODES.map((m) => {
          const transit = m.mode === "TRANSIT" && mode === "TRANSIT";
          return (
            <button key={m.mode} className="chip mode" aria-pressed={m.mode === mode} aria-expanded={transit ? picking : undefined}
              onClick={() => (transit ? setPicking(!picking) : onMode(m.mode))}>
              <ModeName mode={m.mode} />
              {m.mode === "TRANSIT" && <span className="when">{` · ${when}${transit ? " ▾" : ""}`}</span>}
            </button>
          );
        })}
      </div>
      {mode === "TRANSIT" && fallsBack && (
        <small className="warning">Google plans transit only 100 days ahead, so these times are for the next {WEEKDAYS[(departure ?? fallback).weekday]} from today.</small>
      )}
      {picking && mode === "TRANSIT" && (
        <DeparturePicker departure={departure} fallback={fallback} onDone={(d) => {
          setPicking(false);
          onDeparture(d);
        }} />
      )}
      {matrix.pending && <span className="spinner" role="status" aria-label="Updating travel times" />}
      {matrix.offline && <p role="status">{NEEDS_SIGNAL}</p>}
      {matrix.error && (
        <p role="alert">
          {mode === "TRANSIT" ? "Transit" : "Travel"} times failed,{" "}
          <button className="link" aria-label={`Retry ${mode === "TRANSIT" ? "transit" : "travel"} times`} onClick={matrix.retry}>
            retry
          </button>{" "}
          <small>{matrix.error}</small>
        </p>
      )}
      <p className="bar-legend" aria-hidden>
        <i /> within 15′ <i /> 15–30′
      </p>
      {here && list([here])}
      {!groups.booked.length ? list(groups.notBooked) : (
        <>
          {list(groups.booked)}
          {groups.notBooked.length > 0 && (
            // Opened while the selected Stay is in it, so the Stay the minutes are from is always in view.
            <details className="not-booked" open={showRest || groups.notBooked.some((g) => g.stay.id === selectedId)} onToggle={(e) => setShowRest(e.currentTarget.open)}>
              <summary>
                Not booked ({groups.notBooked.length})
                {topNotBooked && !noTimes(topNotBooked) && !unavailable(topNotBooked) && (
                  <span className="summary-best"> · best: {topNotBooked.stay.name}, {topNotBooked.near}{"\u00a0"}within{"\u00a0"}<Min text="15′" /></span>
                )}
              </summary>
              {list(groups.notBooked)}
            </details>
          )}
        </>
      )}
      <footer>
        <small className="beta">Walking and cycling routes are in beta and may be missing sidewalks or bike paths.</small>
      </footer>
    </section>
  );
}

// The Place card's minutes from every Stay in all three modes, in panel order (booked first), with the selected Stay
// highlighted and, once any Stay is booked, the unbooked ones greyed.
export function MinutesTable({ placeId, stays, matrices, selectedId, departure }: {
  placeId: string;
  stays: Stay[];
  matrices: Record<Mode, MatrixState>;
  selectedId?: string;
  departure: string; // "Sat 20:00", the departure the transit minutes are for
}) {
  if (!stays.length) return null;
  const anyBooked = stays.some((s) => s.booked);
  // A time, "—" for no route, "…" while not computed (or when that mode's matrix failed, which the note below says).
  const cell = (m: MatrixState, stayId: string) => {
    const v = minutesOf(m.minutes, stayId, placeId);
    if (v === undefined) return <span title={m.offline ? NEEDS_SIGNAL : m.error ? "Times failed" : "Not computed yet"}>…</span>;
    return <Min text={minutesText(v)} />;
  };
  const offline = MODES.some((m) => matrices[m.mode].offline);
  const failed = MODES.filter((m) => matrices[m.mode].error);
  const rowClass = (s: Stay) => [s.id === selectedId && "selected", anyBooked && !s.booked && s.id !== HERE_ID && "unbooked"].filter(Boolean).join(" ") || undefined;
  return (
    <table className="minutes">
      {(offline || failed.length > 0) && (
        <caption className="table-note">
          {offline && <span>{NEEDS_SIGNAL}. </span>}
          {failed.map((m) => (
            <span key={m.mode}>
              {m.label} times unavailable.{" "}
              <button className="link" aria-label={`Retry ${m.label.toLowerCase()} times`} onClick={matrices[m.mode].retry}>
                Retry
              </button>{" "}
            </span>
          ))}
        </caption>
      )}
      <thead>
        <tr>
          <th scope="col">Stay</th>
          {MODES.map((m) => <th key={m.mode} scope="col"><ModeName mode={m.mode} />{m.mode === "TRANSIT" && ` · ${departure}`}</th>)}
        </tr>
      </thead>
      <tbody>
        {stays.map((s) => (
          <tr key={s.id} className={rowClass(s)} aria-current={s.id === selectedId || undefined}>
            <th scope="row">{s.name}</th>
            {MODES.map((m) => <td key={m.mode}>{cell(matrices[m.mode], s.id)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
