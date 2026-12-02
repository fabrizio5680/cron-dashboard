import { expect, test, type Page } from "@playwright/test";
import { E2E_FIXTURES, FAKE_DRAG, FAKE_TAP } from "../src/google/e2e-fixtures";
import { memberEdit, readDoc, seedDoc, signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const MARCO = "marco@example.com";
const [ROOKIES, DAMPKRING, SAVOY] = E2E_FIXTURES.places;
const OFF = { lat: 52.3, lng: 4.8 };
const daysAgo = (days: number) => new Date(Date.now() - days * 86400_000);
const PLACE = "trips/ams/places/p1";
const STAY = "trips/ams/stays/s1";

test.beforeEach(async () => {
  await wipe();
  await seedDoc("trips/ams", {
    name: "Amsterdam", startDate: "2027-05-01", endDate: "2027-05-04", timeZone: "Europe/Amsterdam",
    memberEmails: [ANA, MARCO], createdBy: ANA, mapCenter: { lat: 52.37, lng: 4.89 }, mapZoom: 14,
  });
  await seedDoc("trips/ams/interests/coffee", { name: "Coffeeshop", color: "#188038", addedBy: ANA });
});

const seedPlace = (fields: object) =>
  seedDoc(PLACE, { name: "Rookies", note: "", interestId: "coffee", positionSource: "google", addedBy: MARCO, ...fields });
const seedStay = (fields: object) =>
  seedDoc(STAY, { name: "The Savoy", note: "", precision: "approximate", positionSource: "google", addedBy: MARCO, ...fields });

async function open(page: Page) {
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  await expect(page.getByRole("heading", { name: "Amsterdam" })).toBeVisible();
}

const fetchedAt = async (path: string) => new Date((await readDoc(path))?.positionFetchedAt ?? 0).getTime();

test("a locked pin can't be dragged or moved until a Member unlocks it, and the rules hold its position", async ({ page }) => {
  await seedPlace({ googlePlaceId: ROOKIES.id, position: ROOKIES.location, positionFetchedAt: daysAgo(1) });
  await open(page);
  await page.getByRole("button", { name: "Pin: Rookies" }).click();
  await page.getByRole("checkbox", { name: "Pin locked" }).click();
  await expect.poll(async () => (await readDoc(PLACE))?.locked).toBe(true);
  // The save is announced with a way back, and the card says how to move the pin again.
  await expect(page.getByRole("status").filter({ hasText: "Pin locked." })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Pin locked" })).toHaveAccessibleDescription("Untick to move the pin or change its place.");
  await expect(page.getByRole("button", { name: "Drag Rookies" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Move pin" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Change place" })).toHaveCount(0);

  // A client that skips the app still can't move it, but may edit the rest.
  expect(await memberEdit(PLACE, MARCO, { position: FAKE_DRAG, positionSource: "member" })).toBe(403);
  expect(await memberEdit(PLACE, MARCO, { note: "Still here" })).toBe(200);
  expect(await readDoc(PLACE)).toMatchObject({ position: ROOKIES.location, note: "Still here", locked: true });

  await page.getByRole("checkbox", { name: "Pin locked" }).click();
  await expect.poll(async () => "locked" in ((await readDoc(PLACE)) ?? {})).toBe(false);
  await page.getByRole("button", { name: "Drag Rookies" }).click();
  await expect.poll(() => readDoc(PLACE)).toMatchObject({ position: FAKE_DRAG, positionSource: "member" });
});

test("a position over 25 days old is refreshed on open, taking Google's new place ID, and is not an edit", async ({ page }) => {
  await seedPlace({ googlePlaceId: "g-rookies-old", position: OFF, positionFetchedAt: daysAgo(26) });
  await seedStay({ googlePlaceId: SAVOY.id, position: OFF, positionFetchedAt: daysAgo(26) });
  const before = Date.now() - 60_000;
  await open(page);

  await expect.poll(() => readDoc(PLACE)).toMatchObject({ googlePlaceId: ROOKIES.id, position: ROOKIES.location, positionSource: "google" });
  await expect.poll(() => readDoc(STAY)).toMatchObject({ googlePlaceId: SAVOY.id, position: SAVOY.location, positionSource: "google" });
  for (const path of [PLACE, STAY]) {
    expect(await fetchedAt(path)).toBeGreaterThan(before);
    expect(await readDoc(path)).not.toHaveProperty("editedBy");
  }
  await expect(page.getByRole("button", { name: "Pin: Rookies" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pin: The Savoy" })).toBeVisible();
});

test("an expired position is never shown; when its refresh fails the item is listed as unplaced, and placed again", async ({ page }) => {
  await seedPlace({ googlePlaceId: "g-gone", position: OFF, positionFetchedAt: daysAgo(40) });
  await seedStay({ googlePlaceId: SAVOY.id, position: OFF, positionFetchedAt: daysAgo(40) });
  await open(page);

  // The Stay's refresh succeeds and its pin comes back; the Place's fails and it loses its position, but not its Google ID.
  await expect.poll(() => readDoc(STAY)).toMatchObject({ position: SAVOY.location });
  await expect(page.getByRole("button", { name: "Pin: The Savoy" })).toBeVisible();
  await expect.poll(async () => (await readDoc(PLACE))?.position).toBeUndefined();
  const gone = await readDoc(PLACE);
  expect(gone).toMatchObject({ googlePlaceId: "g-gone", positionSource: "google" });
  expect(gone).not.toHaveProperty("positionFetchedAt");
  expect(gone).not.toHaveProperty("editedBy");
  await expect(page.getByRole("button", { name: "Pin: Rookies" })).toHaveCount(0);

  await page.getByRole("button", { name: "Place again: Rookies" }).click();
  await expect(page.getByLabel("Search Places")).toHaveValue("Rookies");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("button", { name: ROOKIES.label }).click();
  await expect(page.getByRole("button", { name: "Pin: Rookies" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Place again: Rookies" })).toHaveCount(0);
  await expect.poll(() => readDoc(PLACE)).toMatchObject({ googlePlaceId: ROOKIES.id, position: ROOKIES.location, positionSource: "google", editedBy: ANA });
});

for (const kind of ["Place", "Stay"] as const) {
  test(`a Member corrects a ${kind}: Change place, drag, Move pin, then Not on Google`, async ({ page }) => {
    const path = kind === "Place" ? PLACE : STAY;
    const name = kind === "Place" ? "Rookies" : "The Savoy";
    const start = kind === "Place" ? ROOKIES : SAVOY;
    await (kind === "Place" ? seedPlace : seedStay)({ googlePlaceId: start.id, position: start.location, positionFetchedAt: daysAgo(1) });
    await open(page);
    const pin = page.getByRole("button", { name: `Pin: ${name}` });

    // Change place: search again, the name already typed in; another match replaces the Google fields.
    await pin.click();
    await page.getByRole("button", { name: "Change place" }).click();
    await expect(page.getByLabel("Search Places")).toHaveValue(name);
    await page.getByLabel("Search Places").fill("dampkring");
    await page.getByRole("button", { name: "Search" }).click();
    await page.getByRole("button", { name: DAMPKRING.label }).click();
    await expect.poll(() => readDoc(path)).toMatchObject({
      name, googlePlaceId: DAMPKRING.id, position: DAMPKRING.location, positionSource: "google", editedBy: ANA,
    });
    expect(await fetchedAt(path)).toBeGreaterThan(Date.now() - 60_000);

    // Drag: the Member's own position; the Google ID (and a Stay's precision) stay.
    await page.getByRole("button", { name: `Drag ${name}` }).click();
    await expect.poll(() => readDoc(path)).toMatchObject({ position: FAKE_DRAG, positionSource: "member", googlePlaceId: DAMPKRING.id });
    expect(await readDoc(path)).not.toHaveProperty("positionFetchedAt");
    if (kind === "Stay") expect((await readDoc(path))?.precision).toBe("approximate");

    // Move pin: the same, by a tap.
    await pin.click();
    await page.getByRole("button", { name: "Move pin" }).click();
    await expect(page.getByRole("status").filter({ hasText: /^Tap the map where .+ is$/ })).toBeVisible();
    await page.getByRole("button", { name: "Tap the map" }).click();
    await expect.poll(() => readDoc(path)).toMatchObject({ position: FAKE_TAP, positionSource: "member", googlePlaceId: DAMPKRING.id });

    // Not on Google: the Google ID goes, and a tap places the pin.
    await pin.click();
    await page.getByRole("button", { name: "Change place" }).click();
    await page.getByRole("button", { name: "Not on Google: place by hand" }).click();
    await page.getByRole("button", { name: "Tap the map" }).click();
    await expect.poll(async () => (await readDoc(path))?.googlePlaceId).toBeUndefined();
    expect(await readDoc(path)).toMatchObject({ position: FAKE_TAP, positionSource: "member", editedBy: ANA, addedBy: MARCO });
    await pin.click();
    await expect(page.getByText("Added by marco · edited by ana, just now")).toBeVisible();
  });
}
