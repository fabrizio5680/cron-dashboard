import type { LatLng, Mode } from "./adapter";
import type { FakeFixtures } from "./fake";

// Where the comparison e2e seeds its Stays and Places, and the minutes the fake matrix answers between them:
// one row per Stay, in the order [Rookies, Dampkring, Siberië]; null is no route.
export const COMPARE = {
  stays: { canal: { lat: 52.364, lng: 4.884 }, dam: { lat: 52.3731, lng: 4.8926 }, east: { lat: 52.3608, lng: 4.9389 } },
  places: { rookies: { lat: 52.3634, lng: 4.8828 }, dampkring: { lat: 52.3683, lng: 4.8908 }, siberie: { lat: 52.3794, lng: 4.8889 } },
  minutes: {
    WALK: { canal: [5, 12, 25], dam: [16, 6, 9], east: [30, 28, 40] },
    BICYCLE: { canal: [3, 4, 9], dam: [5, 3, 6], east: [9, 9, 12] },
    TRANSIT: { canal: [20, 18, null], dam: [12, 10, 20], east: [10, 11, 14] },
  },
};

const at = (p: LatLng) => `${p.lat},${p.lng}`;
const table = (mode: Mode) =>
  Object.fromEntries(
    Object.entries(COMPARE.minutes[mode]).flatMap(([stay, row]) =>
      Object.values(COMPARE.places).flatMap((place, i) =>
        row[i] === null ? [] : [[`${at(COMPARE.stays[stay as keyof typeof COMPARE.stays])}>${at(place)}`, row[i]]],
      ),
    ),
  );

// What the fake Google answers in e2e builds. Specs import this to know the expected search hits and minutes.
export const E2E_FIXTURES: FakeFixtures = {
  places: [
    { id: "g-rookies", label: "Rookies, Korte Leidsedwarsstraat, Amsterdam", location: { lat: 52.3634, lng: 4.8828 }, formerIds: ["g-rookies-old"] },
    { id: "g-dampkring", label: "Original Dampkring, Handboogstraat, Amsterdam", location: { lat: 52.3683, lng: 4.8908 } },
    { id: "g-savoy", label: "The Savoy, Damrak, Amsterdam", location: { lat: 52.3765, lng: 4.8965 } },
  ],
  minutes: { WALK: table("WALK"), BICYCLE: table("BICYCLE"), TRANSIT: table("TRANSIT") },
};

// Where the fake map's "Tap the map" button taps.
export const FAKE_TAP = { lat: 52.3702, lng: 4.8952 };
// Where the fake map's "Drag <name>" buttons drop a pin.
export const FAKE_DRAG = { lat: 52.3711, lng: 4.8999 };
