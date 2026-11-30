import { useEffect, useState, type ReactNode } from "react";
import { AdvancedMarker, APIProvider, Circle, InfoWindow, Map, Pin, useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
import { FAKE_DRAG, FAKE_TAP } from "./google/e2e-fixtures";
import type { LatLng } from "./google/adapter";
import type { Camera, MapView } from "./trips";

// An approximate pin (a Stay whose host gave only an area) gets a ±400 m circle.
// label: text shown above the pin (a Place's minutes from the selected Stay), greyed with a pending mark while `pending`
// (its matrix recomputes). scale: below 1 for a dimmed (not booked) Stay.
export type MapPin = {
  id: string; name: string; position: LatLng; color: string; glyph: string; approximate?: boolean; label?: string; pending?: boolean; scale?: number;
};
type Props = {
  initial: MapView;
  onCamera: (camera: Camera) => void;
  pins: MapPin[];
  onPin: (id: string) => void;
  // A pin dragged to a new position. Resolves false when the move failed, and the pin goes back to its stored position.
  onDrag: (id: string, at: LatLng) => Promise<boolean>;
  // Set only while a tap places something; a tap then doesn't open Google's own place card.
  onTap?: (at: LatLng) => void;
  card?: { at: LatLng; content: ReactNode; onClose: () => void };
  // Set by choosing a list row: the map centres on `at` and zooms to at least FOCUS_ZOOM. A new object refocuses.
  focus?: { at: LatLng } | null;
};

const FOCUS_ZOOM = 16;

// A real Google Map: the Trip's Map ID (vector, no tilt or rotation), Google's POIs and the transit layer.
function GoogleTripMap({ initial, onCamera, pins, onPin, onDrag, onTap, card, focus }: Props) {
  // Bumped per pin when a drag fails: the new key remounts the marker at its stored position, not where it was dropped.
  const [resets, setResets] = useState<Record<string, number>>({});
  return (
    <APIProvider apiKey={import.meta.env.VITE_MAPS_KEY}>
      <Map
        mapId={import.meta.env.VITE_MAP_ID}
        renderingType="VECTOR"
        tiltInteractionEnabled={false}
        headingInteractionEnabled={false}
        clickableIcons
        mapTypeControl={false}
        fullscreenControl={false}
        {...("bounds" in initial ? { defaultBounds: { ...initial.bounds, padding: 48 } } : { defaultCenter: initial.center, defaultZoom: initial.zoom })}
        onCameraChanged={(e) => onCamera({ center: e.detail.center, zoom: e.detail.zoom })}
        onClick={(e) => {
          if (!onTap || !e.detail.latLng) return;
          e.stop();
          onTap(e.detail.latLng);
        }}
      >
        {pins.map((p) => (
          <AdvancedMarker
            key={`${p.id}:${resets[p.id] ?? 0}`}
            position={p.position}
            title={p.name}
            onClick={() => onPin(p.id)}
            onDragEnd={async (e) => {
              if (e.latLng && !(await onDrag(p.id, e.latLng.toJSON()))) setResets((r) => ({ ...r, [p.id]: (r[p.id] ?? 0) + 1 }));
            }}
          >
            <Pin background={p.color} borderColor="#fff" glyphColor="#fff" glyphText={p.glyph} scale={p.scale} />
          </AdvancedMarker>
        ))}
        {/* A Pin replaces its marker's whole content, so a label is its own marker, lifted above the pin by CSS. */}
        {pins
          .filter((p) => p.label)
          .map((p) => (
            <AdvancedMarker key={`label-${p.id}`} position={p.position} zIndex={1}>
              <span className="pin-label" aria-busy={p.pending}>{p.label}</span>
            </AdvancedMarker>
          ))}
        {pins
          .filter((p) => p.approximate)
          .map((p) => (
            <Circle
              key={`circle-${p.id}`}
              center={p.position}
              radius={400}
              strokeColor={p.color}
              strokeOpacity={0.5}
              strokeWeight={1}
              fillColor={p.color}
              fillOpacity={0.05}
              clickable={false}
            />
          ))}
        {card && (
          // A focused pin stays centred: the card opens where it is instead of panning the map.
          <InfoWindow position={card.at} pixelOffset={[0, -40]} onClose={card.onClose} disableAutoPan={!!focus}>
            {card.content}
          </InfoWindow>
        )}
      </Map>
      <TransitLayer />
      <Focus focus={focus} />
    </APIProvider>
  );
}

function TransitLayer() {
  const map = useMap();
  const maps = useMapsLibrary("maps");
  useEffect(() => {
    if (!map || !maps) return;
    const layer = new maps.TransitLayer();
    layer.setMap(map);
    return () => layer.setMap(null);
  }, [map, maps]);
  return null;
}

function Focus({ focus }: { focus: Props["focus"] }) {
  const map = useMap();
  useEffect(() => {
    if (!map || !focus) return;
    map.panTo(focus.at);
    map.setZoom(Math.max(map.getZoom() ?? 0, FOCUS_ZOOM));
  }, [map, focus]);
  return null;
}

// E2E stand-in (VITE_FAKE_GOOGLE=1): prints the view it was given, can zoom and tap at FAKE_TAP, and draws pins as
// buttons ("Pin: <name>", text = glyph), drags each pin to FAKE_DRAG with "Drag <name>", draws labels as
// "Label on <name>" and approximate circles as "±400 m around <name>", so no Google call is made.
// A focus moves the printed centre to the pin, so e2e sees it centred.
function FakeTripMap({ initial, onCamera, pins, onPin, onDrag, onTap, card, focus }: Props) {
  const [camera, setCamera] = useState<Camera | null>("center" in initial ? initial : null);
  useEffect(() => {
    if (camera) onCamera(camera);
  }, [camera, onCamera]);
  useEffect(() => {
    if (focus) setCamera((c) => ({ center: focus.at, zoom: Math.max(c?.zoom ?? 0, FOCUS_ZOOM) }));
  }, [focus]);
  const text = camera
    ? `center ${camera.center.lat},${camera.center.lng} zoom ${camera.zoom}`
    : "bounds" in initial && `bounds ${initial.bounds.south},${initial.bounds.west} ${initial.bounds.north},${initial.bounds.east}`;
  return (
    <div className="fake-map">
      <span data-testid="map">{text}</span>
      {camera && <button onClick={() => setCamera({ ...camera, zoom: camera.zoom + 1 })}>Zoom in</button>}
      {onTap && <button onClick={() => onTap(FAKE_TAP)}>Tap the map</button>}
      <div>
        {pins.map((p) => (
          <button key={p.id} className="glyph" style={{ background: p.color, scale: p.scale }} aria-label={`Pin: ${p.name}`} onClick={() => onPin(p.id)}>
            {p.glyph}
          </button>
        ))}
        {pins.map((p) => (
          <button key={`drag-${p.id}`} onClick={() => onDrag(p.id, FAKE_DRAG)}>
            Drag {p.name}
          </button>
        ))}
        {pins
          .filter((p) => p.label)
          .map((p) => (
            <span key={`label-${p.id}`} className="pin-label" role="img" aria-label={`Label on ${p.name}`} aria-busy={p.pending}>
              {p.label}
            </span>
          ))}
        {pins
          .filter((p) => p.approximate)
          .map((p) => (
            <span key={`circle-${p.id}`} role="img" aria-label={`±400 m around ${p.name}`}>
              ◯
            </span>
          ))}
      </div>
      {card && (
        <div className="sheet fake-card">
          {card.content}
          <button onClick={card.onClose}>Close</button>
        </div>
      )}
    </div>
  );
}

export const TripMap = import.meta.env.VITE_FAKE_GOOGLE === "1" ? FakeTripMap : GoogleTripMap;
