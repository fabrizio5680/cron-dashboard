import { expect, test, type Page } from "@playwright/test";
import { COMPARE } from "../src/google/e2e-fixtures";
import { seedDoc, signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
// The fake matrix answers the minutes in COMPARE (src/google/e2e-fixtures.ts).
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const added = { addedBy: ANA, note: "", positionSource: "member" };

test.beforeEach(async () => {
  await wipe();
  await seedDoc("trips/ams", {
    name: "Amsterdam", startDate: "2027-05-01", endDate: "2027-05-04", timeZone: "Europe/Amsterdam",
    memberEmails: [ANA], createdBy: ANA, mapCenter: { lat: 52.37, lng: 4.89 }, mapZoom: 14,
  });
  await seedDoc("trips/ams/interests/coffee", { name: "Coffeeshop", color: "#188038", addedBy: ANA });
  await seedDoc("trips/ams/interests/bar", { name: "Smoker-friendly bar", color: "#8430ce", addedBy: ANA });
  await seedDoc("trips/ams/places/rookies", { ...added, name: "Rookies", interestId: "coffee", position: COMPARE.places.rookies });
  await seedDoc("trips/ams/places/dampkring", { ...added, name: "Dampkring", interestId: "coffee", position: COMPARE.places.dampkring });
  await seedDoc("trips/ams/places/siberie", { ...added, name: "Siberië", interestId: "bar", position: COMPARE.places.siberie });
  await seedDoc("trips/ams/stays/canal", {
    ...added, name: "Canal flat", link: "https://www.airbnb.nl/rooms/4242", checkIn: "2027-05-01", checkOut: "2027-05-04",
    totalPriceCents: 45000, precision: "approximate", position: COMPARE.stays.canal,
  });
  await seedDoc("trips/ams/stays/dam", {
    ...added, name: "The Savoy", link: "https://www.booking.com/hotel/nl/the-savoy.html", totalPriceCents: 60000,
    precision: "exact", position: COMPARE.stays.dam,
  });
  await seedDoc("trips/ams/stays/east", { ...added, name: "Aunt's place", precision: "exact", position: COMPARE.stays.east });
});

async function open(page: Page) {
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  await expect(page.getByRole("heading", { name: "Amsterdam" })).toBeVisible();
}

const panel = (page: Page) => page.getByRole("region", { name: "Compare Stays" });
const order = (page: Page) => panel(page).getByRole("listitem").locator("strong");
const row = (page: Page, name: string) => panel(page).getByRole("listitem").filter({ hasText: name }).getByRole("button");
const labels = (page: Page) => ["Rookies", "Dampkring", "Siberië"].map((p) => page.getByRole("img", { name: `Label on ${p}` }));
const expectLabels = async (page: Page, texts: string[]) => {
  for (const [i, label] of labels(page).entries()) await expect(label).toHaveText(texts[i]);
};

test("Stays are ranked by Places within 15′ in the chosen mode, and the top one labels the pins", async ({ page }) => {
  await open(page);
  // Walk: the Savoy and the canal flat both have 2 within 15′; the Savoy's median is lower.
  await expect(order(page)).toHaveText(["The Savoy", "Canal flat", "Aunt's place"]);
  await expect(row(page, "The Savoy")).toHaveAttribute("aria-pressed", "true");
  await expect(row(page, "The Savoy")).toContainText("Booking.com · €600.00 total");
  await expect(row(page, "The Savoy")).toContainText("2 of 3 within 15′ · median 9′");
  await expect(row(page, "Canal flat")).toContainText("Airbnb · €150.00 a night · approx. location");
  await expect(row(page, "Canal flat").getByRole("img")).toHaveAccessibleName("1 within 10′, 1 within 20′, 1 within 30′");
  await expectLabels(page, ["16′", "6′", "9′"]);
  await expect(panel(page).getByText("Walking and cycling routes are in beta and may be missing sidewalks or bike paths.")).toBeVisible();

  await panel(page).getByRole("button", { name: "🚲 Cycle" }).click();
  await expect(order(page)).toHaveText(["Canal flat", "The Savoy", "Aunt's place"]);
  await panel(page).getByRole("button", { name: "🚆 Transit" }).click();
  await expect(order(page)).toHaveText(["Aunt's place", "The Savoy", "Canal flat"]);
  await expectLabels(page, ["10′", "11′", "14′"]);
});

test("selecting a Stay labels every Place pin with its minutes from that Stay", async ({ page }) => {
  await open(page);
  await row(page, "Canal flat").click();
  await expect(row(page, "Canal flat")).toHaveAttribute("aria-pressed", "true");
  await expect(row(page, "The Savoy")).toHaveAttribute("aria-pressed", "false");
  await expectLabels(page, ["5′", "12′", "25′"]);
  await panel(page).getByRole("button", { name: "🚆 Transit" }).click();
  await expectLabels(page, ["20′", "18′", "—"]);
});

test("hiding an Interest's Places re-ranks the Stays on the Places still shown", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /Smoker-friendly bar/ }).click();
  await expect(page.getByRole("button", { name: "Pin: Siberië" })).toHaveCount(0);
  await expect(order(page)).toHaveText(["Canal flat", "The Savoy", "Aunt's place"]);
  await expect(row(page, "Canal flat")).toContainText("2 of 2 within 15′");
});

test("the Place card lists minutes from every Stay in all three modes, the selected Stay highlighted", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Pin: Siberië" }).click();
  const table = page.getByRole("table");
  await expect(table.getByRole("columnheader")).toHaveText(["Stay", "🚶 Walk", "🚲 Cycle", "🚆 Transit · Sat 20:00"]);
  const cells = (name: string) => table.getByRole("row", { name: new RegExp(`^${name}`) }).getByRole("cell");
  await expect(cells("The Savoy")).toHaveText(["9′", "6′", "20′"]);
  await expect(cells("Canal flat")).toHaveText(["25′", "9′", "—"]);
  await expect(cells("Aunt's place")).toHaveText(["40′", "12′", "14′"]);
  await expect(table.getByRole("row", { name: /^The Savoy/ })).toHaveAttribute("aria-current", "true");
  await expect(table.getByRole("row", { name: /^Canal flat/ })).not.toHaveAttribute("aria-current");
});
