import type { LatLng } from "../google/adapter";
import { PickPosition, type Draft, type FixMode } from "../places/PlacesPanel";
import type { PositionKind } from "./positions";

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
