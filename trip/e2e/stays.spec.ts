import { expect, test, type Page } from "@playwright/test";
import { E2E_FIXTURES, FAKE_TAP } from "../src/google/e2e-fixtures";
import { readDoc, readDocs, seedDoc, signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const MARCO = "marco@example.com";
const SAVOY = E2E_FIXTURES.places.find((p) => p.id === "g-savoy")!;
const BOOKING = "https://www.booking.com/hotel/nl/the-savoy.en-gb.html?checkin=2027-05-01&checkout=2027-05-04&group_adults=2&no_rooms=1";
const AIRBNB = "https://www.airbnb.nl/rooms/4242?check_in=2027-05-02&check_out=2027-05-04&adults=3";

test.beforeEach(async () => {
  await wipe();
  await seedDoc("trips/ams", {
    name: "Amsterdam", startDate: "2027-05-01", endDate: "2027-05-04", timeZone: "Europe/Amsterdam",
    memberEmails: [ANA, MARCO], createdBy: ANA, mapCenter: { lat: 52.37, lng: 4.89 }, mapZoom: 14,
  });
});

async function open(page: Page) {
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  await expect(page.getByRole("heading", { name: "Amsterdam" })).toBeVisible();
}

const stays = () => readDocs("trips/ams/stays");
const approximate = (page: Page) => page.getByRole("checkbox", { name: "Approximate location (±400 m)" });
const circle = (page: Page, name: string) => page.getByRole("img", { name: `±400 m around ${name}` });

test("a Member adds a Stay from a Booking.com link, placed by search", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Add Stay" }).click();
  await page.getByLabel("Search Places").fill("savoy");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("button", { name: SAVOY.label }).click();

  // The form starts with Google's name for the hit and the Trip's dates.
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("The Savoy");
  await expect(page.getByLabel("Check-in")).toHaveValue("2027-05-01");
  await expect(page.getByLabel("Check-out")).toHaveValue("2027-05-04");
  await page.getByLabel("Link").fill(BOOKING);
  await expect(page.getByLabel("Guests")).toHaveValue("2");
  await page.getByLabel("Total price").fill("450");
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page.getByRole("heading", { name: "The Savoy" })).toBeVisible();
  await expect(page.getByText("Booking.com", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open listing ↗" })).toHaveAttribute("href", BOOKING);
  await expect(page.getByText("1–4 May 2027 · 3 nights")).toBeVisible();
  await expect(page.getByText("2 guests")).toBeVisible();
  await expect(page.getByText("€450 total · €150 a night")).toBeVisible();
  await expect(approximate(page)).not.toBeChecked();
  await expect(circle(page, "The Savoy")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Pin: The Savoy" }).locator('[data-pictogram="bed"]')).toBeVisible();
  await expect(page.getByText("Added by ana")).toBeVisible();

  await expect.poll(stays).toMatchObject([{
    name: "The Savoy", note: "", link: BOOKING, checkIn: "2027-05-01", checkOut: "2027-05-04", guests: 2, totalPriceCents: 45000,
    precision: "exact", googlePlaceId: SAVOY.id, position: SAVOY.location, positionSource: "google", addedBy: ANA,
  }]);
  const [saved] = await stays();
  expect(saved).not.toHaveProperty("source");
  expect(typeof saved.positionFetchedAt).toBe("string");
});

test("a Member pastes an Airbnb link first, then places the Stay by a tap: it starts approximate with a circle", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Add Stay" }).click();
  // The link comes before the position, as when coming back from Find Stays; the form keeps it and its dates.
  await page.getByLabel("Link").fill(AIRBNB);
  await page.getByRole("button", { name: "Tap the map" }).click();
  await expect(page.getByLabel("Link")).toHaveValue(AIRBNB);
  await expect(page.getByLabel("Check-in")).toHaveValue("2027-05-02");
  await expect(page.getByLabel("Guests")).toHaveValue("3");
  await page.getByLabel("Name", { exact: true }).fill("Canal flat");
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page.getByText("Airbnb", { exact: true })).toBeVisible();
  await expect(page.getByText("3 guests")).toBeVisible();
  await expect(approximate(page)).toBeChecked();
  await expect(circle(page, "Canal flat")).toBeVisible();
  await expect.poll(stays).toMatchObject([{
    name: "Canal flat", link: AIRBNB, checkIn: "2027-05-02", checkOut: "2027-05-04", guests: 3,
    precision: "approximate", position: FAKE_TAP, positionSource: "member",
  }]);
  const [saved] = await stays();
  expect(saved).not.toHaveProperty("totalPriceCents");
  expect(saved).not.toHaveProperty("googlePlaceId");
});

test("a Member adds a Stay with no link: no open-listing button and nothing derived", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Add Stay" }).click();
  await page.getByRole("button", { name: "Tap the map" }).click();
  // A tap has no Google name; the dates still start as the Trip's.
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Check-out")).toHaveValue("2027-05-04");
  await page.getByLabel("Name", { exact: true }).fill("Aunt's place");
  await page.getByLabel("Check-in").fill("2027-05-01");
  await page.getByLabel("Check-out").fill("2027-05-01");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert")).toHaveText("Check-out must be after check-in");
  await page.getByLabel("Check-out").fill("");
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page.getByRole("heading", { name: "Aunt's place" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open listing ↗" })).toHaveCount(0);
  await expect.poll(stays).toMatchObject([{ name: "Aunt's place", checkIn: "2027-05-01", precision: "exact", positionSource: "member" }]);
  const [saved] = await stays();
  for (const field of ["link", "checkOut", "guests", "totalPriceCents"]) expect(saved).not.toHaveProperty(field);
});

test("a Member edits a Stay someone else added, flips its precision and deletes it", async ({ page }) => {
  await seedDoc("trips/ams/stays/s1", {
    name: "The Savoy", note: "", link: BOOKING, checkIn: "2027-05-01", checkOut: "2027-05-04", guests: 2, totalPriceCents: 45000,
    precision: "exact", position: SAVOY.location, positionSource: "member", addedBy: MARCO,
  });
  await open(page);
  await page.getByRole("button", { name: "Pin: The Savoy" }).click();
  await expect(page.getByText("Added by marco")).toBeVisible();

  await page.getByRole("button", { name: "Edit" }).click();
  await expect(page.getByLabel("Total price")).toHaveValue("450");
  await page.getByLabel("Guests").fill("4");
  await page.getByLabel("Total price").fill("");
  await page.getByLabel("Note").fill("Ask for a canal view");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("4 guests")).toBeVisible();
  await expect(page.getByText("Ask for a canal view")).toBeVisible();
  await expect(page.getByText("Added by marco · edited by ana, just now")).toBeVisible();
  await expect.poll(() => readDoc("trips/ams/stays/s1")).toMatchObject({ guests: 4, note: "Ask for a canal view", addedBy: MARCO, editedBy: ANA });
  expect(await readDoc("trips/ams/stays/s1")).not.toHaveProperty("totalPriceCents");

  await approximate(page).click();
  await expect(approximate(page)).toBeChecked();
  await expect(circle(page, "The Savoy")).toBeVisible();
  await expect.poll(async () => (await readDoc("trips/ams/stays/s1"))?.precision).toBe("approximate");
  await approximate(page).click();
  await expect(approximate(page)).not.toBeChecked();
  await expect(circle(page, "The Savoy")).toHaveCount(0);
  await expect.poll(async () => (await readDoc("trips/ams/stays/s1"))?.precision).toBe("exact");

  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Yes, delete" }).click();
  await expect(page.getByRole("button", { name: "Pin: The Savoy" })).toHaveCount(0);
  await expect.poll(() => readDoc("trips/ams/stays/s1")).toBeNull();
});

test("the Stay form shows what a link filled in, the nights and the price a night", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Add Stay" }).click();
  await page.getByLabel("Link").fill(AIRBNB);
  // Under the link: its site, dates and guests, so the quiet fill-in is visible before the position is picked.
  await expect(page.getByText("Airbnb · 2–4 May 2027 · 3 guests")).toBeVisible();
  await page.getByRole("button", { name: "Tap the map" }).click();
  await expect(page.getByLabel("Check-out")).toHaveAccessibleDescription(/^\d+ nights?$/);
  await page.getByLabel("Check-in").fill("2027-05-01");
  await page.getByLabel("Check-out").fill("2027-05-04");
  await page.getByLabel("Total price").fill("450");
  await expect(page.getByLabel("Check-out")).toHaveAccessibleDescription("3 nights");
  await expect(page.getByLabel("Total price")).toHaveAccessibleDescription("€150 a night");
});
