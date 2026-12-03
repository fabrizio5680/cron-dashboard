import { expect, test, type Page } from "@playwright/test";
import { E2E_FIXTURES } from "../src/google/e2e-fixtures";
import { seedDoc, signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const [ROOKIES] = E2E_FIXTURES.places;
const SAVOY = E2E_FIXTURES.places.find((p) => p.id === "g-savoy")!;

// A Trip with one Interest, one Place and one Stay, ending on `endDate`.
async function seedTrip(id: string, name: string, endDate: string) {
  await seedDoc(`trips/${id}`, {
    name, startDate: "2020-01-01", endDate, timeZone: "Europe/Amsterdam",
    memberEmails: [ANA], createdBy: ANA, mapCenter: { lat: 52.37, lng: 4.89 }, mapZoom: 14,
  });
  await seedDoc(`trips/${id}/interests/coffee`, { name: "Coffeeshop", color: "#188038", addedBy: ANA });
  await seedDoc(`trips/${id}/places/p1`, {
    name: `Rookies ${id}`, note: "", interestId: "coffee", position: ROOKIES.location, positionSource: "member", addedBy: ANA,
  });
  await seedDoc(`trips/${id}/stays/s1`, {
    name: `Savoy ${id}`, precision: "exact", position: SAVOY.location, positionSource: "member", addedBy: ANA,
  });
}

test.beforeEach(async () => {
  await wipe();
  await seedTrip("ams", "Amsterdam", "2099-05-04");
  await seedTrip("rome", "Rome", "2099-06-04");
  await seedTrip("paris", "Paris", "2020-01-04");
});

const places = (page: Page) => page.getByRole("region", { name: "Places" });

test.setTimeout(60_000);

test("an upcoming Trip never opened shows its lists offline after the Trips list loaded online; a past Trip shows none", async ({ page, context }) => {
  await page.goto("/");
  await signIn(page, ANA);
  await expect(page.getByRole("link", { name: "Paris" })).toBeVisible();
  expect(await page.evaluate(async () => !!(await navigator.serviceWorker.ready).active)).toBe(true);

  // The preload listeners have no visible sign: give them a moment on the list online, then try the Trip offline, and
  // retry the pair if they hadn't landed yet.
  let settle = 0;
  await expect(async () => {
    await context.setOffline(false);
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Paris" })).toBeVisible();
    await page.waitForTimeout((settle += 1000));
    await context.setOffline(true);
    await page.goto("/trips/rome");
    await expect(page.getByRole("heading", { name: "Rome" })).toBeVisible({ timeout: 5000 });
    await expect(places(page).getByRole("button", { name: /Rookies rome/ })).toBeVisible({ timeout: 5000 });
  }).toPass({ timeout: 40_000 });
  await expect(page.getByRole("status").filter({ hasText: /^Offline$/ })).toBeVisible();
  await expect(page.getByRole("region", { name: "Compare Stays" })).toContainText("Savoy rome");
  await page.getByRole("button", { name: "Trip menu" }).click();
  await page.getByRole("button", { name: "Interests" }).click();
  await expect(page.getByRole("region", { name: "Interests" })).toContainText("Coffeeshop");

  // The past Trip's name and dates came with the Trips list, but none of its lists did.
  await page.goto("/trips/paris");
  await expect(page.getByRole("heading", { name: "Paris" })).toBeVisible();
  await expect(places(page)).toHaveCount(0);
  await expect(page.getByText("Savoy paris")).toHaveCount(0);
  await context.setOffline(false);
});
