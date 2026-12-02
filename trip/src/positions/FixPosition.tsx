import { useState, type ReactNode } from "react";
import { errorText } from "../errorText";
import { useGoogle, type LatLng, type PlaceHit } from "../google/adapter";
import type { Draft, PositionKind } from "./positions";

// The first step of adding a Place or a Stay: pick a Google search hit, or tap the map (TripView passes the tap on).
// Change place reuses it with the name as the query and `alternative` (Not on Google) in place of the tap hint.
export function PickPosition({ label, what, near, onDraft, onCancel, initialQuery = "", alternative }: {
  label: string;
  what: string;
  near?: LatLng;
  onDraft: (d: Draft) => void;
  onCancel: () => void;
  initialQuery?: string;
  alternative?: ReactNode;
}) {
  const google = useGoogle();
  const [query, setQuery] = useState(initialQuery);
  const [hits, setHits] = useState<PlaceHit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const attempt = (what: () => Promise<unknown>) => what().then(() => setError(null), (e) => setError(errorText(e)));

  return (
    <section className="sheet" aria-label={label}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          attempt(async () => setHits(await google.searchPlaces(query.trim(), near)));
        }}
      >
        <label>
          Search Places <input value={query} onChange={(e) => setQuery(e.target.value)} required />
        </label>{" "}
        <button type="submit">Search</button>
      </form>
      {hits?.length === 0 && <p>No matches. Tap the map instead.</p>}
      {hits && hits.length > 0 && (
        <ul className="hits">
          {hits.map((h) => (
            <li key={h.id}>
              <button
                aria-label={h.label}
                onClick={() =>
                  attempt(async () => {
                    const found = await google.getPlaceLocation(h.id);
                    if (!found) throw new Error("Google no longer knows that place");
                    onDraft({ googlePlaceId: found.id, position: found.location, name: h.name });
                  })
                }
              >
                <span>{h.name}</span>
                {/* Google's label is "name, address"; the address goes on its own line. */}
                <small>{h.label.startsWith(h.name) ? h.label.slice(h.name.length).replace(/^,\s*/, "") : h.label}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      {alternative ?? <p>Or tap the map where the {what} is.</p>}
      {error && <p role="alert">{error}</p>}
      <button onClick={onCancel}>Cancel</button>
    </section>
  );
}

// Correcting a match from a Place or Stay card: search again (Change place), or tap a new position (Move pin).
export type FixMode = "change" | "move";
export const FixButtons = ({ onFix }: { onFix: (mode: FixMode) => void }) => (
  <>
    <button onClick={() => onFix("change")}>Change place</button> <button onClick={() => onFix("move")}>Move pin</button>
  </>
);

// What is being placed again. "hand" is Not on Google: like "move", the next map tap places it.
export type Fixing = { kind: PositionKind; id: string; name: string; mode: FixMode | "hand" };

// Change place searches again with the name filled in; Move pin and Not on Google wait for a tap (TripView passes it on).
export function FixPosition({ fixing, near, onMode, onDraft, onCancel }: {
  fixing: Fixing;
  near?: LatLng;
  onMode: (mode: Fixing["mode"]) => void;
  onDraft: (d: Draft) => void;
  onCancel: () => void;
}) {
  if (fixing.mode === "change")
    return (
      <PickPosition
        label={`Change place: ${fixing.name}`}
        what={fixing.name}
        near={near}
        initialQuery={fixing.name}
        onDraft={onDraft}
        onCancel={onCancel}
        alternative={<button onClick={() => onMode("hand")}>Not on Google: place by hand</button>}
      />
    );
  return (
    <section className="sheet" aria-label={`Place ${fixing.name} by hand`}>
      <p>Tap the map where {fixing.name} is.</p>
      <button onClick={onCancel}>Cancel</button>
    </section>
  );
}
