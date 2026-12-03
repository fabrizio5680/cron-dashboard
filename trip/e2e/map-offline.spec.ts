import { expect, test } from "@playwright/test";
import { E2E_FIXTURES } from "../src/google/e2e-fixtures";
import { seedDoc, signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const [ROOKIES] = E2E_FIXTURES.places;

test.beforeEach(async () => {
  await wipe();
  await seedDoc("trips/ams", {
    name: "Amsterdam", startDate: "2027-05-01", endDate: "2027-05-04", timeZone: "Europe/Amsterdam",
    memberEmails: [ANA], createdBy: ANA, mapCenter: { lat: 52.37, lng: 4.89 }, mapZoom: 14,
  });
  await seedDoc("trips/ams/interests/coffee", { name: "Coffeeshop", color: "#188038", addedBy: ANA });
  await seedDoc("trips/ams/places/p1", {
    name: "Rookies", note: "", interestId: "coffee", position: ROOKIES.location, positionSource: "member", addedBy: ANA,
  });
});

test("a Trip opened offline shows its lists and \"Map needs signal\", and the map mounts once online", async ({ page }) => {
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  const map = page.getByTestId("map");
  await expect(map).toBeVisible();

  // A map already up stays up when signal drops.
  await page.context().setOffline(true);
  await expect(page.getByRole("status").filter({ hasText: /^Offline$/ })).toBeVisible();
  await expect(map).toBeVisible();
  await expect(page.getByText("Map needs signal")).toHaveCount(0);

  // A cold start offline: the lists come from the cache, the map slot waits for signal.
  await page.reload();
  await expect(page.getByRole("region", { name: "Places" }).getByRole("button", { name: /Rookies/ })).toBeVisible();
  await expect(page.getByText("Map needs signal")).toBeVisible();
  await expect(map).toHaveCount(0);

  await page.context().setOffline(false);
  await expect(map).toBeVisible();
  await expect(page.getByText("Map needs signal")).toHaveCount(0);
});
