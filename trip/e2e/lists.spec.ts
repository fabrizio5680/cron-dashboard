import { expect, test, type Page } from "@playwright/test";
import { COMPARE } from "../src/google/e2e-fixtures";
import { readDoc, seedDoc, signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
// The fake map prints its camera ("center lat,lng zoom z"), so a focused pin shows as the map's centre.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const added = { addedBy: ANA, note: "", positionSource: "member" };
const rating = (score: number, count: number) => ({ score, count, source: "Google via Wanderlog", takenOn: "2026-11" });

async function seedTrip({ stays = true } = {}) {
  await wipe();
  await seedDoc("trips/ams", {
    name: "Amsterdam", startDate: "2027-05-01", endDate: "2027-05-04", timeZone: "Europe/Amsterdam",
    memberEmails: [ANA], createdBy: ANA, mapCenter: { lat: 52.37, lng: 4.89 }, mapZoom: 14,
  });
  await seedDoc("trips/ams/interests/coffee", { name: "Coffeeshop", color: "green", addedBy: ANA });
  await seedDoc("trips/ams/interests/bar", { name: "Smoker-friendly bar", color: "violet", addedBy: ANA });
  await seedDoc("trips/ams/places/rookies", { ...added, name: "Rookies", interestId: "coffee", position: COMPARE.places.rookies, rating: rating(4.6, 3246) });
  await seedDoc("trips/ams/places/dampkring", { ...added, name: "Dampkring", interestId: "coffee", position: COMPARE.places.dampkring, rating: rating(4.4, 4328) });
  await seedDoc("trips/ams/places/siberie", { ...added, name: "Siberië", interestId: "bar", position: COMPARE.places.siberie, rating: rating(4.7, 2264) });
  await seedDoc("trips/ams/places/nowhere", { ...added, name: "Nowhere", interestId: "coffee" });
  if (stays) {
    await seedDoc("trips/ams/stays/dam", { ...added, name: "The Savoy", precision: "exact", position: COMPARE.stays.dam });
    await seedDoc("trips/ams/stays/canal", { ...added, name: "Canal flat", precision: "exact", position: COMPARE.stays.canal });
  }
}

async function open(page: Page) {
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  await expect(page.getByRole("heading", { name: "Amsterdam" })).toBeVisible();
}

const placeList = (page: Page) => page.getByRole("region", { name: "Places" });
const placeRows = (page: Page) => placeList(page).getByRole("listitem").locator("strong");
const placeRow = (page: Page, name: string) => placeList(page).getByRole("listitem").filter({ hasText: name }).getByRole("button");
const stayRow = (page: Page, name: string) => page.getByRole("region", { name: "Compare Stays" }).getByRole("listitem").filter({ hasText: name }).getByRole("button");
const map = (page: Page) => page.getByTestId("map");
const centre = ({ lat, lng }: { lat: number; lng: number }) => `center ${lat},${lng} zoom 16`;

test.describe("desktop", () => {
  test.beforeEach(() => seedTrip());

  test("Tab reaches the bar and the panel before the map", async ({ page }) => {
    await open(page);
    // Start from the top of the page, as after a fresh load.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Trips" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Trip menu" })).toBeFocused();
    // The panel comes next, so its first stop is not one of the map's.
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest(".trip-panel"))).toBe(true);
  });

  test("the Place list shows each placed Place's glyph, minutes and Rating; choosing a row centres its pin and opens its card", async ({ page }) => {
    await open(page);
    // The Savoy is selected (top-ranked on foot): Dampkring 6′, Siberië 9′, Rookies 16′. Nowhere has no position.
    await expect(placeRows(page)).toHaveText(["Dampkring", "Siberië", "Rookies"]);
    await expect(placeRow(page, "Siberië")).toContainText("SB");
    await expect(placeRow(page, "Siberië")).toContainText("9′");
    await expect(placeRow(page, "Siberië")).toContainText("4.7");

    await placeRow(page, "Rookies").click();
    await expect(map(page)).toHaveText(centre(COMPARE.places.rookies));
    await expect(page.getByRole("heading", { name: "Rookies" })).toBeVisible();
    await expect(page.getByText("4.6 · 3,246 reviews · Google via Wanderlog, Nov 2026")).toBeVisible();
    await expect(placeRow(page, "Rookies")).toHaveAttribute("aria-current", "true");
    // The card links to each site's own map of Stays around the Place, for the Trip's dates.
    const { lat, lng } = COMPARE.places.rookies;
    await expect(page.getByRole("link", { name: "Booking.com ↗" })).toHaveAttribute("href", new RegExp(`latitude=${lat}&longitude=${lng}&checkin=2027-05-01&checkout=2027-05-04`));
    await expect(page.getByRole("link", { name: "Airbnb ↗" })).toHaveAttribute("href", /^https:\/\/www\.airbnb\.com\/s\/homes\?.*checkin=2027-05-01&checkout=2027-05-04/);
  });

  test("a pin tap highlights its row; choosing a Stay row selects it, fits it with its Places within 15′ and opens its card", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Pin: Siberië" }).click();
    await expect(placeRow(page, "Siberië")).toHaveAttribute("aria-current", "true");
    await expect(placeRow(page, "Rookies")).not.toHaveAttribute("aria-current", "true");

    await stayRow(page, "Canal flat").click();
    await expect(stayRow(page, "Canal flat")).toHaveAttribute("aria-pressed", "true");
    await expect(stayRow(page, "Canal flat")).toHaveAttribute("aria-current", "true");
    // On foot Canal flat has Rookies 5′ and Dampkring 12′ within 15′; Siberië (25′) is left out of the view.
    await expect(map(page)).toHaveText(`fit ${COMPARE.stays.canal.lat},${COMPARE.stays.canal.lng} with 2 Places`);
    await expect(page.getByRole("heading", { name: "Canal flat" })).toBeVisible();
    await expect(placeRow(page, "Siberië")).not.toHaveAttribute("aria-current", "true");
  });

  test("the sort switches the order and is remembered on this device; a chip hides its rows", async ({ page }) => {
    await open(page);
    const sort = (name: string) => placeList(page).getByRole("button", { name, exact: true });
    await expect(sort("Minutes")).toHaveAttribute("aria-pressed", "true");
    await sort("A–Z").click();
    await expect(placeRows(page)).toHaveText(["Dampkring", "Rookies", "Siberië"]);
    await sort("Rating").click();
    await expect(placeRows(page)).toHaveText(["Siberië", "Rookies", "Dampkring"]);

    await page.reload();
    await expect(sort("Rating")).toHaveAttribute("aria-pressed", "true");
    await expect(placeRows(page)).toHaveText(["Siberië", "Rookies", "Dampkring"]);

    await page.getByRole("button", { name: "Coffeeshop", exact: true }).click();
    await expect(placeRows(page)).toHaveText(["Siberië"]);
  });

  test("a Member edits and clears a Place's Rating", async ({ page }) => {
    await open(page);
    await placeRow(page, "Rookies").click();
    await page.getByRole("button", { name: "Edit" }).click();
    await page.getByLabel("Score").fill("4.2");
    await page.getByLabel("Reviews").fill("12");
    await page.getByLabel("Source").fill("Greenmeister");
    await page.getByLabel("Taken").fill("2026-10");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("4.2 · 12 reviews · Greenmeister, Oct 2026")).toBeVisible();
    await expect.poll(async () => (await readDoc("trips/ams/places/rookies"))?.rating).toEqual({ score: 4.2, count: 12, source: "Greenmeister", takenOn: "2026-10" });

    await page.getByRole("button", { name: "Edit" }).click();
    await page.getByLabel("Score").fill("");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText(/reviews ·/)).toHaveCount(0);
    // editedBy is already ANA from the first edit, so wait on the cleared field itself.
    await expect.poll(async () => "rating" in ((await readDoc("trips/ams/places/rookies")) ?? {})).toBe(false);
    expect(await readDoc("trips/ams/places/rookies")).toMatchObject({ editedBy: ANA });
  });
});

test("a long Place list can be filtered by name; rows read minutes and Ratings as words", async ({ page }) => {
  await seedTrip();
  for (let i = 1; i <= 8; i++) await seedDoc(`trips/ams/places/extra${i}`, { ...added, name: `Extra ${i}`, interestId: "bar", position: COMPARE.places.siberie });
  await open(page);
  await expect(placeRow(page, "Siberië").getByRole("img", { name: "9 minutes" })).toBeVisible();
  await expect(placeRow(page, "Siberië")).toContainText("rated 4.7");
  await page.getByRole("searchbox", { name: "Find a Place" }).fill("sib");
  await expect(placeRows(page)).toHaveText(["Siberië"]);
  await page.getByRole("searchbox", { name: "Find a Place" }).fill("zz");
  await expect(placeList(page).getByText("No Place called “zz”.")).toBeVisible();
});

test("with no placed Stay the Place list is A–Z and Minutes is disabled", async ({ page }) => {
  await seedTrip({ stays: false });
  await open(page);
  await expect(placeList(page).getByRole("button", { name: "Minutes", exact: true })).toBeDisabled();
  await expect(placeList(page).getByRole("button", { name: "A–Z", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(placeRows(page)).toHaveText(["Dampkring", "Rookies", "Siberië"]);
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 800 } });
  test.beforeEach(() => seedTrip());

  test("the sheet toggles between peek and half; a card opens in the sheet over the lists", async ({ page }) => {
    await open(page);
    const handle = page.getByRole("button", { name: "Lists" });
    await expect(handle).toHaveAttribute("aria-expanded", "false");
    // Peek is one line: the selected Stay's score. The Add actions wait in half.
    await expect(page.getByRole("button", { name: /^The Savoy · 2 of 3 within 15 minutes/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add Place" })).toBeHidden();
    await expect(placeList(page)).toBeHidden();

    // On a phone a card opens in the sheet, not over the map; Close returns to where the sheet was.
    await page.getByRole("button", { name: "Pin: Siberië" }).click();
    await expect(page.getByRole("heading", { name: "Siberië" })).toBeVisible();
    await expect(handle).toHaveAttribute("aria-expanded", "true");
    await page.getByRole("button", { name: "Close" }).click();
    await expect(handle).toHaveAttribute("aria-expanded", "false");

    await handle.click();
    await expect(handle).toHaveAttribute("aria-expanded", "true");
    await expect(placeList(page)).toBeVisible();
    await handle.click();
    await expect(placeList(page)).toBeHidden();
    await handle.click();

    // Choosing a row centres its pin and shows its card in the sheet, the lists hidden behind it.
    await placeRow(page, "Dampkring").click();
    await expect(placeList(page)).toBeHidden();
    await expect(page.getByRole("heading", { name: "Dampkring" })).toBeVisible();
    await expect(map(page)).toHaveText(centre(COMPARE.places.dampkring));
    await page.getByRole("button", { name: "Close" }).click();

    // Add Place lives in half and keeps the sheet there.
    await handle.click();
    await page.getByRole("button", { name: "Add Place" }).click();
    await expect(handle).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByLabel("Search Places")).toBeVisible();
  });

  test("the sheet's band carries the Trip's header and peek line, and at half the travel mode", async ({ page }) => {
    await open(page);
    const band = page.getByRole("banner");
    const walk = page.getByRole("button", { name: "Walk", exact: true });
    // No bar floats over the map: the band tops the sheet, low on the screen.
    expect((await band.boundingBox())!.y).toBeGreaterThan(400);
    await expect(band.getByRole("link", { name: "Trips" })).toBeVisible();
    await expect(band.getByRole("heading", { name: "Amsterdam" })).toBeVisible();
    await expect(band.getByText("1–4 May · just you", { exact: true })).toBeVisible();
    await expect(band.getByRole("button", { name: "Trip menu" })).toBeVisible();
    await expect(band.getByRole("button", { name: /^The Savoy · 2 of 3 within 15 minutes/ })).toBeVisible();
    await expect(walk).toBeHidden();

    await page.getByRole("button", { name: "Lists" }).click();
    await expect(band.getByRole("heading", { name: "Amsterdam" })).toBeVisible();
    await expect(band.getByRole("button", { name: /^The Savoy ·/ })).toBeHidden();
    // The mode control continues the band, straight under the Trip's name.
    await expect(walk).toBeVisible();
    const b = (await band.boundingBox())!;
    expect((await walk.boundingBox())!.y - (b.y + b.height)).toBeLessThan(24);
    // One segmented row: the three modes side by side, each a thumb-sized target.
    const transit = page.getByRole("button", { name: /^Transit/ });
    expect((await transit.boundingBox())!.y).toBe((await walk.boundingBox())!.y);
    expect((await transit.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await transit.click();
    await expect(transit).toHaveAttribute("aria-pressed", "true");
    expect((await transit.boundingBox())!.y).toBe((await walk.boundingBox())!.y);
    // Still one row with nothing cut off on a narrow phone.
    await page.setViewportSize({ width: 360, height: 800 });
    expect((await transit.boundingBox())!.y).toBe((await walk.boundingBox())!.y);
    expect(await transit.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  });

  test("the Interest chips sit in one row across the top of the map and toggle an Interest", async ({ page }) => {
    await open(page);
    const coffee = page.locator(".trip-map").getByRole("button", { name: "Coffeeshop", exact: true });
    await expect(coffee).toBeVisible();
    const box = (await coffee.boundingBox())!;
    expect(box.y).toBeLessThan(60);
    expect(box.height).toBeGreaterThanOrEqual(44);
    // "Minutes from …" sits under the row.
    const minutes = page.getByRole("status").filter({ hasText: "Minutes from" });
    expect((await minutes.boundingBox())!.y).toBeGreaterThanOrEqual(box.y + box.height);

    await coffee.click();
    await expect(coffee).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("button", { name: /^Pin: Rookies/ })).toHaveCount(0);
    await coffee.click();
    await expect(page.getByRole("button", { name: /^Pin: Rookies/ })).toHaveCount(1);
  });

  test("the Trip menu opens from the keyboard next to its button, on screen, at peek and at half", async ({ page }) => {
    await open(page);
    const menuButton = page.getByRole("button", { name: "Trip menu" });
    const band = page.getByRole("banner");
    for (const grow of [false, true]) {
      if (grow) await page.getByRole("button", { name: "Lists" }).click();
      await menuButton.focus();
      await page.keyboard.press("Enter");
      await expect(menuButton).toHaveAttribute("aria-expanded", "true");
      // It opens from the band: upward at peek, downward at half.
      const m = (await page.getByRole("navigation").boundingBox())!;
      const b = (await band.boundingBox())!;
      if (grow) expect(Math.abs(m.y - (b.y + b.height))).toBeLessThan(12);
      else expect(Math.abs(m.y + m.height - b.y)).toBeLessThan(12);
      expect(m.y).toBeGreaterThanOrEqual(0);
      expect(m.y + m.height).toBeLessThanOrEqual(page.viewportSize()!.height);
      // A short screen scrolls the menu rather than cutting it off.
      for (const item of ["Save this view", "Members", "Sign out", "Delete Trip"]) {
        await page.getByRole("button", { name: item }).scrollIntoViewIfNeeded();
        await expect(page.getByRole("button", { name: item })).toBeInViewport({ ratio: 1 });
      }
      await page.getByRole("button", { name: "Members" }).focus();
      await page.keyboard.press("Escape");
      await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    }
    // A shorter screen (a rotation, a keyboard) re-fits the open menu.
    await menuButton.click();
    await page.setViewportSize({ width: 390, height: 600 });
    await expect.poll(async () => { const m = (await page.getByRole("navigation").boundingBox())!; return m.y + m.height; }).toBeLessThanOrEqual(600);
  });
});
