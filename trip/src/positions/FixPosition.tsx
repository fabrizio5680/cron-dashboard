import { useState, type ReactNode } from "react";
import { errorText } from "../errorText";
import { useGoogle, type LatLng, type PlaceHit } from "../google/adapter";
import { FormHead, Icon, ICON } from "../form";
import { SignalButton, useOnline } from "../online";
import type { Draft, PositionKind } from "./positions";

// The first step of adding a Place or a Stay: pick a Google search hit, or tap the map (TripView passes the tap on).
// Change place reuses it with the name as the query and `alternative` (Not on Google) in place of the tap hint.
// children: fields that come before the search (Add Stay's Link).
export function PickPosition({ label, what, near, onDraft, onCancel, initialQuery = "", alternative, children }: {
  label: string;
  what: string;
  near?: LatLng;
  onDraft: (d: Draft) => void;
  onCancel: () => void;
  initialQuery?: string;
  alternative?: ReactNode;
  children?: ReactNode;
}) {
  const google = useGoogle();
  const [query, setQuery] = useState(initialQuery);
  const [hits, setHits] = useState<PlaceHit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const attempt = (what: () => Promise<unknown>) => what().then(() => setError(null), (e) => setError(errorText(e)));
  // Google's label is "name, address"; the address is shown on its own line and carried into the form's header.
  const address = (h: PlaceHit) => (h.label.startsWith(h.name) ? h.label.slice(h.name.length).replace(/^,\s*/, "") : h.label);

  return (
    <section className="sheet item-form" aria-label={label}>
      <FormHead
        title={label}
        source={alternative ? `Search Google again for ${what}.` : <><Icon d={ICON.touch} /> Search Google, or tap the map where the {what} is.</>}
      />
      {children}
      <form
        className="search-row"
        role="search"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim()) attempt(async () => setHits(await google.searchPlaces(query.trim(), near)));
        }}
      >
        <span className="search-field">
          <Icon d={ICON.search} />
          <input type="search" aria-label="Search Places" placeholder={`Search Google for the ${what === "Place" || what === "Stay" ? what : "place"}`} value={query} onChange={(e) => setQuery(e.target.value)} />
        </span>
        <SignalButton type="submit" className="primary">
          Search
        </SignalButton>
      </form>
      {hits?.length === 0 && <p className="field-hint">No matches. Try another name, or tap the map instead.</p>}
      {hits && hits.length > 0 && (
        <ul className="hits">
          {hits.map((h) => (
            <li key={h.id}>
              <SignalButton
                aria-label={h.label}
                onClick={() =>
                  attempt(async () => {
                    const found = await google.getPlaceLocation(h.id);
                    if (!found) throw new Error("Google no longer knows that place");
                    onDraft({ googlePlaceId: found.id, position: found.location, name: h.name, address: address(h) });
                  })
                }
              >
                <Icon d={ICON.place} />
                <span>{h.name}</span>
                <small>{address(h)}</small>
              </SignalButton>
            </li>
          ))}
        </ul>
      )}
      {alternative}
      {error && <p role="alert" className="field-error">{error}</p>}
      <div className="form-actions">
        <button type="button" className="text" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </section>
  );
}

// Correcting a match from a Place or Stay card: search again (Change place), or tap a new position (Move pin).
export type FixMode = "change" | "move";
export const FixButtons = ({ onFix }: { onFix: (mode: FixMode) => void }) => (
  <>
    <SignalButton onClick={() => onFix("change")}>Change place</SignalButton> <SignalButton onClick={() => onFix("move")}>Move pin</SignalButton>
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
  const online = useOnline();
  if (fixing.mode === "change")
    return (
      <PickPosition
        label={`Change place: ${fixing.name}`}
        what={fixing.name}
        near={near}
        initialQuery={fixing.name}
        onDraft={onDraft}
        onCancel={onCancel}
        alternative={<SignalButton className="link" onClick={() => onMode("hand")}>Not on Google: place by hand</SignalButton>}
      />
    );
  return (
    <section className="sheet item-form" aria-label={`Place ${fixing.name} by hand`}>
      <FormHead title={fixing.mode === "move" ? `Move ${fixing.name}` : `Place ${fixing.name} by hand`} source={online ? <><Icon d={ICON.touch} /> Tap the map where {fixing.name} is.</> : "Placing needs signal"} />
      <div className="form-actions">
        <button type="button" className="text" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </section>
  );
}
