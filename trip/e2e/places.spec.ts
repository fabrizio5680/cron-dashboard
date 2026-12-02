import { expect, test, type Page } from "@playwright/test";
import { E2E_FIXTURES, FAKE_TAP } from "../src/google/e2e-fixtures";
import { readDoc, readDocs, seedDoc, signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const MARCO = "marco@example.com";
const GREEN = "#188038";
const PURPLE = "#8430ce";
const [ROOKIES] = E2E_FIXTURES.places;

test.beforeEach(async () => {
  await wipe();
  await seedDoc("trips/ams", {
    name: "Amsterdam", startDate: "2027-05-01", endDate: "2027-05-04", timeZone: "Europe/Amsterdam",
    memberEmails: [ANA, MARCO], createdBy: ANA, mapCenter: { lat: 52.37, lng: 4.89 }, mapZoom: 14,
  });
  await seedDoc("trips/ams/interests/coffee", { name: "Coffeeshop", color: GREEN, addedBy: ANA });
  await seedDoc("trips/ams/interests/bar", { name: "Smoker-friendly bar", color: PURPLE, addedBy: ANA });
});

async function open(page: Page) {
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  await expect(page.getByRole("heading", { name: "Amsterdam" })).toBeVisible();
}

async function fillPlace(page: Page, name: string, interest: string, note: string) {
  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByRole("radiogroup", { name: "Interest" }).getByRole("radio", { name: interest }).click();
  await page.getByLabel("Note").fill(note);
  await page.getByRole("button", { name: "Save" }).click();
}

const places = async () => (await readDocs("trips/ams/places")).sort((a, b) => a.name.localeCompare(b.name));

test("a Member adds a Place by search: the form starts with Google's name (ADR 0002), and the ID and position come from Google", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Add Place" }).click();
  await page.getByLabel("Search Places").fill("rookies");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("button", { name: ROOKIES.label }).click();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Rookies");
  // The map moves to the pick, so its + pin is in view before Save.
  await expect(page.getByTestId("map")).toHaveText(`center ${ROOKIES.location.lat},${ROOKIES.location.lng} zoom 16`);
  await expect(page.getByRole("button", { name: "Pin: New Place" })).toHaveText("+");
  await fillPlace(page, "Rookies", "Coffeeshop", "Reconfirm smoking");

  // The new Place's card opens on its pin.
  await expect(page.getByRole("heading", { name: "Rookies" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open in Google Maps ↗" })).toHaveAttribute(
    "href",
    `https://www.google.com/maps/search/?api=1&query=${ROOKIES.location.lat}%2C${ROOKIES.location.lng}&query_place_id=${ROOKIES.id}`,
  );
  await expect(page.getByText("Added by ana")).toBeVisible();
  await expect(page.getByRole("button", { name: "Pin: Rookies" })).toHaveText("C");

  await expect.poll(places).toMatchObject([{
    name: "Rookies", note: "Reconfirm smoking", interestId: "coffee", googlePlaceId: ROOKIES.id,
    position: ROOKIES.location, positionSource: "google", locked: true, addedBy: ANA,
  }]);
  const [saved] = await places();
  expect(typeof saved.positionFetchedAt).toBe("string");
  expect(Object.values(saved)).not.toContain(ROOKIES.label);
});

test("a Member adds a Place by tapping the map", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Add Place" }).click();
  // The chip over the map says a tap will place the Place, and goes once it has.
  const chip = page.getByRole("status").filter({ hasText: "Tap the map where the Place is" });
  await expect(chip).toBeVisible();
  await page.getByRole("button", { name: "Tap the map" }).click();
  await expect(chip).toHaveCount(0);
  // A pin marks the tapped spot until the Place is saved.
  await expect(page.getByRole("button", { name: "Pin: New Place" })).toHaveText("+");
  await expect(page.getByRole("status").filter({ hasText: "Drag the + or tap the map to move it" })).toBeVisible();
  // The Rating fields wait behind a button.
  await expect(page.getByLabel("Score")).toHaveCount(0);
  await page.getByRole("button", { name: "Add a Rating" }).click();
  await expect(page.getByLabel("Score")).toBeVisible();
  await fillPlace(page, "Hill Street Blues", "Smoker-friendly bar", "");
  await expect(page.getByRole("button", { name: "Pin: Hill Street Blues" })).toHaveText("SB");
  await expect(page.getByRole("button", { name: "Pin: New Place" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Open in Google Maps ↗" })).toHaveAttribute(
    "href",
    `https://www.google.com/maps/search/?api=1&query=${FAKE_TAP.lat}%2C${FAKE_TAP.lng}`,
  );
  await expect.poll(places).toMatchObject([{ name: "Hill Street Blues", interestId: "bar", position: FAKE_TAP, positionSource: "member", addedBy: ANA }]);
  const [saved] = await places();
  // Only a Google match starts locked; a tapped pin may still need moving.
  expect(saved).not.toHaveProperty("locked");
  expect(saved).not.toHaveProperty("googlePlaceId");
  expect(saved).not.toHaveProperty("positionFetchedAt");
});

test("a Member edits and deletes a Place someone else added", async ({ page }) => {
  await seedDoc("trips/ams/places/p1", {
    name: "Rookies", note: "", interestId: "coffee", position: ROOKIES.location, positionSource: "member", addedBy: MARCO,
  });
  await open(page);
  await page.getByRole("button", { name: "Pin: Rookies" }).click();
  await expect(page.getByText("Added by marco")).toBeVisible();
  await page.getByRole("button", { name: "Edit" }).click();
  await fillPlace(page, "Rookies (Leidseplein)", "Smoker-friendly bar", "Upstairs");
  await expect(page.getByRole("heading", { name: "Rookies (Leidseplein)" })).toBeVisible();
  await expect(page.getByText("Added by marco · edited by ana, just now")).toBeVisible();
  await expect.poll(() => readDoc("trips/ams/places/p1")).toMatchObject({
    name: "Rookies (Leidseplein)", note: "Upstairs", interestId: "bar", addedBy: MARCO, editedBy: ANA,
  });

  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Yes, delete" }).click();
  await expect(page.getByRole("button", { name: "Pin: Rookies (Leidseplein)" })).toHaveCount(0);
  await expect.poll(() => readDoc("trips/ams/places/p1")).toBeNull();
});

test("Interest chips hide and show Places; a Place with a missing Interest shows the grey ?", async ({ page }) => {
  const at = (lat: number) => ({ lat, lng: 4.89 });
  await seedDoc("trips/ams/places/a", { name: "Abraxas", interestId: "coffee", position: at(52.37), positionSource: "member", addedBy: ANA });
  await seedDoc("trips/ams/places/b", { name: "Bar Alto", interestId: "bar", position: at(52.36), positionSource: "member", addedBy: ANA });
  await seedDoc("trips/ams/places/c", { name: "Orphan", interestId: "gone", position: at(52.35), positionSource: "member", addedBy: ANA });
  await open(page);
  await expect(page.getByRole("button", { name: "Pin: Orphan" })).toHaveText("?");
  await page.getByRole("button", { name: "Pin: Orphan" }).click();
  await expect(page.getByText("No Interest")).toBeVisible();

  const chip = page.getByRole("button", { name: "Coffeeshop", exact: true });
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await chip.click();
  await expect(chip).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("button", { name: /^Pin: / })).toHaveText(["SB", "?"]);
  await chip.click();
  await expect(page.getByRole("button", { name: /^Pin: / })).toHaveCount(3);
});

test("Save with nothing filled shows each problem under its field and moves to the first; nothing is written", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Add Place" }).click();
  await page.getByRole("button", { name: "Tap the map" }).click();
  await expect(page.getByRole("heading", { name: "New Place" })).toBeVisible();
  await expect(page.getByText("A pin you dropped on the map")).toBeVisible();
  await page.getByRole("button", { name: "Save" }).click();
  const name = page.getByLabel("Name", { exact: true });
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(name).toHaveAccessibleDescription("Give the Place a name.");
  await expect(name).toBeFocused();
  await expect(page.getByText("Choose an Interest.")).toBeVisible();
  await fillPlace(page, "Hill Street Blues", "Smoker-friendly bar", "");
  await expect.poll(places).toMatchObject([{ name: "Hill Street Blues", interestId: "bar" }]);
});
