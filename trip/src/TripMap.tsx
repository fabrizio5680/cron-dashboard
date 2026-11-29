import { useEffect, useState } from "react";
import { APIProvider, Map, useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
import type { Camera, MapView } from "./trips";

type Props = { initial: MapView; onCamera: (camera: Camera) => void };

// A real Google Map: the Trip's Map ID (vector, no tilt or rotation), Google's POIs and the transit layer.
function GoogleTripMap({ initial, onCamera }: Props) {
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
      />
      <TransitLayer />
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

// E2E stand-in (VITE_FAKE_GOOGLE=1): prints the view it was given and can zoom, so no Google call is made.
function FakeTripMap({ initial, onCamera }: Props) {
  const [camera, setCamera] = useState<Camera | null>("center" in initial ? initial : null);
  useEffect(() => {
    if (camera) onCamera(camera);
  }, [camera, onCamera]);
  const text = camera
    ? `center ${camera.center.lat},${camera.center.lng} zoom ${camera.zoom}`
    : "bounds" in initial && `bounds ${initial.bounds.south},${initial.bounds.west} ${initial.bounds.north},${initial.bounds.east}`;
  return (
    <div className="fake-map">
      <span data-testid="map">{text}</span>
      {camera && <button onClick={() => setCamera({ ...camera, zoom: camera.zoom + 1 })}>Zoom in</button>}
    </div>
  );
}

export const TripMap = import.meta.env.VITE_FAKE_GOOGLE === "1" ? FakeTripMap : GoogleTripMap;
