import { expect, test, type Page } from "@playwright/test";
import { COMPARE } from "../src/google/e2e-fixtures";
import { readDoc, seedDoc, signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
// The device is put at the fixtures' "east" point, so the fake Routes answers with east's minutes: walking 30′/28′/40′.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const added = { addedBy: ANA, note: "", positionSource: "member" };
const AT = COMPARE.stays.east;

test.use({ geolocation: { latitude: AT.lat, longitude: AT.lng }, permissions: ["geolocation"] });

test.beforeEach(async () => {
  await wipe();
  await seedDoc("trips/ams", {
    name: "Amsterdam", startDate: "2027-05-01", endDate: "2027-05-04", timeZone: "Europe/Amsterdam",
    memberEmails: [ANA], createdBy: ANA, mapCenter: { lat: 52.37, lng: 4.89 }, mapZoom: 14,
  });
  await seedDoc("trips/ams/interests/coffee", { name: "Coffeeshop", color: "#188038", addedBy: ANA });
  await seedDoc("trips/ams/places/rookies", { ...added, name: "Rookies", interestId: "coffee", position: COMPARE.places.rookies });
  await seedDoc("trips/ams/places/dampkring", { ...added, name: "Dampkring", interestId: "coffee", position: COMPARE.places.dampkring });
  await seedDoc("trips/ams/places/siberie", { ...added, name: "Siberië", interestId: "coffee", position: COMPARE.places.siberie });
  await seedDoc("trips/ams/stays/canal", { ...added, name: "Canal flat", precision: "exact", booked: true, position: COMPARE.stays.canal });
});

async function open(page: Page) {
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  await expect(page.getByRole("heading", { name: "Amsterdam" })).toBeVisible();
}

const panel = (page: Page) => page.getByRole("region", { name: "Compare Stays" });
const rows = (page: Page) => panel(page).getByRole("listitem").locator("strong");
const row = (page: Page, name: string) => panel(page).getByRole("listitem").filter({ hasText: name }).getByRole("button");
const placeRow = (page: Page, name: string) => page.getByRole("region", { name: "Places" }).getByRole("listitem").filter({ hasText: name });

test("My location centres the map, comes first and selected, measures the pins from you, and is never saved", async ({ page }) => {
  await open(page);
  // Off until pressed: the booked Stay is selected.
  await expect(row(page, "Canal flat")).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "My location" }).click();
  await expect(page.getByRole("button", { name: "My location" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("map")).toHaveText(`center ${AT.lat},${AT.lng} zoom 16`);
  await expect(rows(page)).toHaveText(["Your location", "Canal flat"]);
  await expect(row(page, "Your location")).toHaveAttribute("aria-pressed", "true");
  await expect(row(page, "Your location")).toContainText("0 of 3 within 15′ · median 30′");
  await expect(placeRow(page, "Rookies")).toContainText("30′");
  await expect(page.getByRole("status").filter({ hasText: "Minutes from Your location" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pin: Your location" })).toBeVisible();

  // A Place card lists your minutes first.
  await page.getByRole("button", { name: "Pin: Siberië" }).click();
  await expect(page.getByRole("table").locator("tbody th")).toHaveText(["Your location", "Canal flat"]);
  await page.getByRole("button", { name: "Close" }).click();

  // Choosing a Stay measures from it instead; your row stays first.
  await row(page, "Canal flat").click();
  await expect(row(page, "Canal flat")).toHaveAttribute("aria-pressed", "true");
  await expect(rows(page)).toHaveText(["Your location", "Canal flat"]);

  // Remembered on this device: still on, and selected again, after a reload.
  await page.reload();
  await expect(row(page, "Your location")).toHaveAttribute("aria-pressed", "true");

  // Nothing about where you are reaches the Trip.
  expect(await readDoc("trips/ams/stays/here")).toBeNull();
  expect(JSON.stringify(await readDoc("trips/ams"))).not.toContain(String(AT.lng));

  await page.getByRole("button", { name: "My location" }).click();
  await expect(rows(page)).toHaveText(["Canal flat"]);
  await expect(page.getByRole("button", { name: "Pin: Your location" })).toHaveCount(0);
});

test.describe("near Places", () => {
  // Next to Canal flat: Rookies (~100 m) and Dampkring (~650 m) are within a 15-minute walk; Siberië (~1.7 km) is not.
  test.use({ geolocation: { latitude: COMPARE.stays.canal.lat, longitude: COMPARE.stays.canal.lng } });

  test("the first fix frames you with the Places about a 15-minute walk away", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "My location" }).click();
    await expect(page.getByTestId("map")).toHaveText(`fit ${COMPARE.stays.canal.lat},${COMPARE.stays.canal.lng} with 2 Places`);
  });
});
