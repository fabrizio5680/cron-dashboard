import type { GoogleAdapter } from "./adapter";

// shortcut: no live Google calls yet; tickets 18 (search), 21 (matrix) and 24 (place location) build them on Places (New) and Routes.
export function createLiveGoogle(_mapsKey: string): GoogleAdapter {
  const notBuilt = () => Promise.reject(new Error("live Google adapter not built yet"));
  return { searchPlaces: notBuilt, getPlaceLocation: notBuilt, computeMatrix: notBuilt };
}
