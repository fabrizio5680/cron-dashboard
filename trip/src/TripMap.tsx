import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AdvancedMarker, APIProvider, CollisionBehavior, Circle, InfoWindow, Map, useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
import { FAKE_DRAG, FAKE_TAP } from "./google/e2e-fixtures";
import type { LatLng } from "./google/adapter";
import type { Camera, MapView } from "./trips";
import { pinText } from "./pinText";
import { useOnline } from "./online";
import { Mark } from "./interests/pictogram";

// A pin's colour, the colour of its mark (ink, or white on a dark Stay or draft pin) and its size, for .tile-pin and .minutes-pin.
const pinStyle = (p: MapPin) => ({ "--pin": p.color, "--mark": p.dark ? "#fff" : undefined, "--scale": p.scale }) as CSSProperties;

// An approximate pin (a Stay whose host gave only an area) gets a ±400 m circle.
// label: a Place's minutes from the selected Stay, drawn inside the pin, greyed with a pending mark while `pending`
// (its matrix recomputes). near: within the ranking's 15′, drawn filled and in front; rank: stacking order, nearer higher.
// scale: below 1 for a dimmed (not booked) Stay; hollow: drawn white with a coloured outline (a not booked Stay).
// caption: a Place's name, written on its pin once the map is zoomed in far enough (see pinText).
// locked: the pin can't be dragged.
export type MapPin = {
  id: string; name: string; position: LatLng; color: string; glyph: string; pictogram?: string; dark?: boolean; approximate?: boolean; label?: string; pending?: boolean;
  near?: boolean; rank?: number; scale?: number; hollow?: boolean; caption?: string; locked?: boolean;
  dot?: boolean; // drawn as the platform's "you are here" dot, not a pin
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
  // Set by choosing a list row: the map centres on `at` and zooms to at least FOCUS_ZOOM, or, given `fit`, frames `at`
  // with those points (no closer than FOCUS_ZOOM). A new object refocuses.
  focus?: { at: LatLng; fit?: LatLng[] } | null;
  // Google's own places and transit hidden: the map switches to the quiet Map ID, whose style turns them off.
  quiet?: boolean;
};

const FOCUS_ZOOM = 16;

// A real Google Map: the Trip's Map ID (vector, no tilt or rotation), Google's POIs and the transit layer.
function GoogleTripMap({ initial, onCamera, pins, onPin, onDrag, onTap, card, focus, quiet }: Props) {
  // Bumped per pin when a drag fails: the new key remounts the marker at its stored position, not where it was dropped.
  const [resets, setResets] = useState<Record<string, number>>({});
  const [zoom, setZoom] = useState<number>();
  return (
    <APIProvider apiKey={import.meta.env.VITE_MAPS_KEY}>
      <Map
        // A Map ID's style can't change at runtime, so hiding Google's places swaps to a second Map ID; the camera carries over.
        mapId={quiet && import.meta.env.VITE_MAP_ID_QUIET ? import.meta.env.VITE_MAP_ID_QUIET : import.meta.env.VITE_MAP_ID}
        renderingType="VECTOR"
        tiltInteractionEnabled={false}
        headingInteractionEnabled={false}
        clickableIcons
        // Crosshair while a tap places something, so the map itself shows it is waiting for one.
        draggableCursor={onTap ? "crosshair" : undefined}
        mapTypeControl={false}
        fullscreenControl={false}
        {...("bounds" in initial ? { defaultBounds: { ...initial.bounds, padding: 48 } } : { defaultCenter: initial.center, defaultZoom: initial.zoom })}
        onCameraChanged={(e) => {
          setZoom(e.detail.zoom);
          onCamera({ center: e.detail.center, zoom: e.detail.zoom });
        }}
        onClick={(e) => {
          if (!onTap || !e.detail.latLng) return;
          e.stop();
          onTap(e.detail.latLng);
        }}
      >
        {pins.map((p) => {
          const text = pinText(p, zoom);
          return (
          <AdvancedMarker
            // The form and the Pictogram are in the key: swapping the tile for the pill, or its mark, in place has left
            // the old one drawn (the Google <Pin> did; kept for the custom marker too).
            key={`${p.id}:${resets[p.id] ?? 0}:${p.caption || p.label ? "pill" : "pin"}:${p.pictogram ?? ""}`}
            position={p.position}
            title={p.label ? `${p.name}, ${p.label}` : p.name}
            zIndex={p.rank}
            draggable={!p.locked}
            // A pin with text, unless within 15′, gives way where it would cover another; zooming in brings it back.
            collisionBehavior={text && !p.near ? CollisionBehavior.OPTIONAL_AND_HIDES_LOWER_PRIORITY : undefined}
            onClick={() => onPin(p.id)}
            onDragEnd={async (e) => {
              if (e.latLng && !(await onDrag(p.id, e.latLng.toJSON()))) setResets((r) => ({ ...r, [p.id]: (r[p.id] ?? 0) + 1 }));
            }}
          >
            {p.dot ? (
              <span className="here-dot" />
            ) : p.caption || p.label ? (
              // One marker per Place, glyph, name and minutes together, so a label can never drift from or hide behind its pin.
              <span className="minutes-pin" data-near={p.near || undefined} aria-busy={p.pending} style={pinStyle(p)}>
                <b>
                  <Mark glyph={p.glyph} pictogram={p.pictogram} />
                </b>
                {text && <span>{text}</span>}
              </span>
            ) : (
              <span className="tile-pin" data-hollow={p.hollow || undefined} style={pinStyle(p)}>
                <Mark glyph={p.glyph} pictogram={p.pictogram} />
              </span>
            )}
          </AdvancedMarker>
          );
        })}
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
          // The card pans the map just enough to show itself: a centred pin leaves only half the map above it, too
          // little for a card with its minutes table, which then opened with its top and close button cut off.
          // onCloseClick, not onClose: 'close' also fires when the window moves to another pin, which would drop the new card.
          <InfoWindow position={card.at} pixelOffset={[0, -40]} onCloseClick={card.onClose}>
            {card.content}
          </InfoWindow>
        )}
      </Map>
      {!quiet && <TransitLayer />}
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
    if (focus.fit?.length) {
      const all = [focus.at, ...focus.fit];
      const lats = all.map((p) => p.lat);
      const lngs = all.map((p) => p.lng);
      map.fitBounds({ south: Math.min(...lats), west: Math.min(...lngs), north: Math.max(...lats), east: Math.max(...lngs) }, 64);
      // A tight cluster would zoom to street level; stop at FOCUS_ZOOM once the fit has landed.
      const idle = map.addListener("idle", () => {
        idle.remove();
        if ((map.getZoom() ?? 0) > FOCUS_ZOOM) map.setZoom(FOCUS_ZOOM);
      });
      return () => idle.remove();
    }
    map.panTo(focus.at);
    map.setZoom(Math.max(map.getZoom() ?? 0, FOCUS_ZOOM));
  }, [map, focus]);
  return null;
}

// E2E stand-in (VITE_FAKE_GOOGLE=1): prints the view it was given, can zoom and tap at FAKE_TAP, and draws pins as
// buttons ("Pin: <name>", text = glyph), drags each unlocked pin to FAKE_DRAG with "Drag <name>", draws labels as
// "Label on <name>" and approximate circles as "±400 m around <name>", so no Google call is made.
// A focus moves the printed centre to the pin, so e2e sees it centred; a framed focus prints "fit <at> with <n> Places".
function FakeTripMap({ initial, onCamera, pins, onPin, onDrag, onTap, card, focus }: Props) {
  const [camera, setCamera] = useState<Camera | null>("center" in initial ? initial : null);
  const [framed, setFramed] = useState<{ at: LatLng; count: number } | null>(null);
  useEffect(() => {
    if (camera) onCamera(camera);
  }, [camera, onCamera]);
  useEffect(() => {
    if (!focus) return;
    if (focus.fit?.length) return setFramed({ at: focus.at, count: focus.fit.length });
    setFramed(null);
    setCamera((c) => ({ center: focus.at, zoom: Math.max(c?.zoom ?? 0, FOCUS_ZOOM) }));
  }, [focus]);
  const text = framed
    ? `fit ${framed.at.lat},${framed.at.lng} with ${framed.count} Places`
    : camera
    ? `center ${camera.center.lat},${camera.center.lng} zoom ${camera.zoom}`
    : "bounds" in initial && `bounds ${initial.bounds.south},${initial.bounds.west} ${initial.bounds.north},${initial.bounds.east}`;
  return (
    <div className="fake-map">
      <span data-testid="map">{text}</span>
      {camera && (
        <button
          onClick={() => {
            setFramed(null);
            setCamera({ ...camera, zoom: camera.zoom + 1 });
          }}
        >
          Zoom in
        </button>
      )}
      {onTap && <button onClick={() => onTap(FAKE_TAP)}>Tap the map</button>}
      <div>
        {pins.map((p) => (
          <button key={p.id} className="glyph" style={{ background: p.color, scale: p.scale }} aria-label={`Pin: ${p.name}`} onClick={() => onPin(p.id)}>
            <Mark glyph={p.glyph} pictogram={p.pictogram} />
          </button>
        ))}
        {pins.filter((p) => !p.locked).map((p) => (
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

const FAKE = import.meta.env.VITE_FAKE_GOOGLE === "1";
const MapImpl = FAKE ? FakeTripMap : GoogleTripMap;

// Set once the Maps script has loaded; it never unloads, so a map shown once stays up when signal drops.
let mapsLoaded = false;
let mapsLoad: Promise<void> | undefined; // the load in flight or done; cleared by a failure

// Loads the Maps script before <APIProvider> mounts. vis.gl keeps a failed load for the page's life (module state), so
// the provider can't retry one; given a loaded `google.maps` it only adopts it. A failed script is removed for the retry.
function loadMaps(): Promise<void> {
  if (FAKE) return Promise.resolve();
  return (mapsLoad ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    const callback = "__tripMapsLoaded";
    (window as unknown as Record<string, () => void>)[callback] = resolve;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(import.meta.env.VITE_MAPS_KEY)}&loading=async&callback=${callback}`;
    script.onerror = () => {
      script.remove();
      mapsLoad = undefined;
      reject(new Error("The Maps script could not load"));
    };
    document.head.append(script);
  }));
}

// The map slot: the map once Maps has loaded; "Map needs signal" while offline or after a failed load. A failed or never
// tried load runs again on the `online` event, without a reload.
export function TripMap(props: Props) {
  const online = useOnline();
  const [state, setState] = useState<"loading" | "failed" | "ready">(mapsLoaded ? "ready" : "loading");
  useEffect(() => {
    if (!online || mapsLoaded) return;
    let live = true;
    loadMaps().then(
      () => {
        mapsLoaded = true;
        if (live) setState("ready");
      },
      () => live && setState("failed"),
    );
    return () => {
      live = false;
    };
  }, [online]);
  if (state === "ready") return <MapImpl {...props} />;
  return <div className="map-needs-signal">{(!online || state === "failed") && "Map needs signal"}</div>;
}
