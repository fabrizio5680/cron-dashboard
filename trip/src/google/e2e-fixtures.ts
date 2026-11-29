import type { FakeFixtures } from "./fake";

// What the fake Google answers in e2e builds. Specs import this to know the expected search hits and minutes.
export const E2E_FIXTURES: FakeFixtures = {
  places: [
    { id: "g-rookies", label: "Rookies, Korte Leidsedwarsstraat, Amsterdam", location: { lat: 52.3634, lng: 4.8828 }, formerIds: ["g-rookies-old"] },
    { id: "g-dampkring", label: "Original Dampkring, Handboogstraat, Amsterdam", location: { lat: 52.3683, lng: 4.8908 } },
    { id: "g-savoy", label: "The Savoy, Damrak, Amsterdam", location: { lat: 52.3765, lng: 4.8965 } },
  ],
  minutes: { WALK: {}, BICYCLE: {}, TRANSIT: {} },
};

// Where the fake map's "Tap the map" button taps.
export const FAKE_TAP = { lat: 52.3702, lng: 4.8952 };
// Where the fake map's "Drag <name>" buttons drop a pin.
export const FAKE_DRAG = { lat: 52.3711, lng: 4.8999 };
