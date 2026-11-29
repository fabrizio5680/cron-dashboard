import type { FakeFixtures } from "./fake";

// What the fake Google answers in e2e builds. Specs import this to know the expected search hits and minutes.
export const E2E_FIXTURES: FakeFixtures = {
  places: [],
  minutes: { WALK: {}, BICYCLE: {}, TRANSIT: {} },
};
