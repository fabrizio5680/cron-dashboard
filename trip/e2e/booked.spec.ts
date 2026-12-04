import { expect, test, type Page } from "@playwright/test";
import { COMPARE } from "../src/google/e2e-fixtures";
import { STAY_BLUE, STAY_GREY } from "../src/stays/stays";
import { readDoc, seedDoc, signIn, wipe } from "./emulator";

// "#0b5fa5" as the browser reports a computed colour: "rgb(11, 95, 165)".
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
// Same seed as comparison.spec.ts. Walk order with nothing booked: The Savoy, Canal flat, Aunt's place.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const added = { addedBy: ANA, note: "", positionSource: "member" };

const seed = async (booked: { canal?: object; east?: object } = {}) => {
  await wipe();
  await seedDoc("trips/ams", {
    name: "Amsterdam", startDate: "2027-05-01", endDate: "2027-05-06", timeZone: "Europe/Amsterdam",
    memberEmails: [ANA], createdBy: ANA, mapCenter: { lat: 52.37, lng: 4.89 }, mapZoom: 14,
  });
  await seedDoc("trips/ams/interests/coffee", { name: "Coffeeshop", color: "green", addedBy: ANA });
  await seedDoc("trips/ams/interests/bar", { name: "Smoker-friendly bar", color: "violet", addedBy: ANA });
  await seedDoc("trips/ams/places/rookies", { ...added, name: "Rookies", interestId: "coffee", position: COMPARE.places.rookies });
  await seedDoc("trips/ams/places/dampkring", { ...added, name: "Dampkring", interestId: "coffee", position: COMPARE.places.dampkring });
  await seedDoc("trips/ams/places/siberie", { ...added, name: "Siberië", interestId: "bar", position: COMPARE.places.siberie });
  await seedDoc("trips/ams/stays/canal", {
    ...added, name: "Canal flat", link: "https://www.airbnb.nl/rooms/4242", checkIn: "2027-05-01", checkOut: "2027-05-04",
    totalPriceCents: 45000, precision: "approximate", position: COMPARE.stays.canal, ...booked.canal,
  });
  await seedDoc("trips/ams/stays/dam", {
    ...added, name: "The Savoy", link: "https://www.booking.com/hotel/nl/the-savoy.html", totalPriceCents: 60000,
    precision: "exact", position: COMPARE.stays.dam,
  });
  await seedDoc("trips/ams/stays/east", { ...added, name: "Aunt's place", precision: "exact", position: COMPARE.stays.east, ...booked.east });
};

async function open(page: Page) {
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  await expect(page.getByRole("heading", { name: "Amsterdam" })).toBeVisible();
}

const panel = (page: Page) => page.getByRole("region", { name: "Compare Stays" });
// Only the visible rows: a collapsed "Not booked" hides its own.
const order = (page: Page) => panel(page).getByRole("listitem").locator("strong");
const row = (page: Page, name: string) => panel(page).getByRole("listitem").filter({ hasText: name }).getByRole("button");
const pin = (page: Page, name: string) => page.getByRole("button", { name: `Pin: ${name}` });

test("a Member books a Stay from its card, can undo it, and clears it again", async ({ page }) => {
  await seed();
  await open(page);
  await pin(page, "Aunt's place").click();
  // One tap saves for everyone, so the card says so and offers Undo, which puts the field back as it was.
  await page.getByRole("checkbox", { name: "Booked" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Marked booked for everyone." })).toBeVisible();
  await expect.poll(() => readDoc("trips/ams/stays/east")).toMatchObject({ booked: true });
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("checkbox", { name: "Booked" })).not.toBeChecked();
  await expect.poll(async () => "booked" in ((await readDoc("trips/ams/stays/east")) ?? {})).toBe(false);
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);

  await page.getByRole("checkbox", { name: "Booked" }).click();
  await expect(page.getByRole("checkbox", { name: "Booked" })).toBeChecked();
  await expect.poll(() => readDoc("trips/ams/stays/east")).toMatchObject({ booked: true, editedBy: ANA, addedBy: ANA });

  // Booked first with its check, the rest ranked inside a collapsed, dimmed "Not booked (2)".
  await page.getByRole("button", { name: "Close" }).click();
  await expect(order(page)).toHaveText(["Aunt's place"]);
  await expect(row(page, "Aunt's place")).toContainText("Booked");
  await expect(row(page, "Aunt's place")).toHaveAttribute("aria-pressed", "true");
  await expect(pin(page, "Aunt's place").locator('[data-pictogram="bed-check"]')).toBeVisible();
  await expect(pin(page, "The Savoy")).toHaveCSS("background-color", rgb(STAY_GREY));
  await panel(page).getByText("Not booked (2)").click();
  await expect(order(page)).toHaveText(["Aunt's place", "The Savoy", "Canal flat"]);
  await expect(row(page, "The Savoy")).not.toContainText("Booked");

  // Clearing the last booking removes the field and restores the normal view.
  await pin(page, "Aunt's place").click();
  // The box is controlled by the snapshot, so click and wait rather than uncheck().
  await page.getByRole("checkbox", { name: "Booked" }).click();
  await expect(page.getByRole("checkbox", { name: "Booked" })).not.toBeChecked();
  await expect.poll(async () => "booked" in ((await readDoc("trips/ams/stays/east")) ?? {})).toBe(false);
  await page.getByRole("button", { name: "Close" }).click();
  await expect(panel(page).getByText(/Not booked/)).toHaveCount(0);
  await expect(order(page)).toHaveText(["The Savoy", "Canal flat", "Aunt's place"]);
  await expect(pin(page, "Aunt's place").locator('[data-pictogram="bed"]')).toBeVisible();
  await expect(pin(page, "The Savoy")).toHaveCSS("background-color", rgb(STAY_BLUE));
});

const twoBooked = { canal: { booked: true }, east: { booked: true, checkIn: "2027-05-04", checkOut: "2027-05-06" } };

test("on open the booked Stay covering today is selected, in the Trip's time zone", async ({ page }) => {
  await seed(twoBooked);
  // 23:30 UTC on 4 May is already 5 May in Amsterdam: Aunt's place covers it.
  await page.clock.setFixedTime(new Date("2027-05-04T23:30:00Z"));
  await open(page);
  await expect(order(page)).toHaveText(["Canal flat", "Aunt's place"]);
  await expect(row(page, "Aunt's place")).toHaveAttribute("aria-pressed", "true");
  await expect(row(page, "Canal flat")).toHaveAttribute("aria-pressed", "false");
  await expect(panel(page).getByText("Not booked (1)")).toBeVisible();

  // The Place card lists the booked Stays first and the unbooked one greyed below.
  await pin(page, "Siberië").click();
  const rows = page.getByRole("table").locator("tbody tr");
  await expect(rows.locator("th")).toHaveText(["Canal flat", "Aunt's place", "The Savoy"]);
  await expect(rows.nth(2)).toHaveClass("unbooked");
  await expect(rows.nth(1)).toHaveClass("selected");
});

test("before any booked dates, the next upcoming booked Stay is selected", async ({ page }) => {
  await seed(twoBooked);
  await page.clock.setFixedTime(new Date("2027-04-01T12:00:00Z"));
  await open(page);
  await expect(row(page, "Canal flat")).toHaveAttribute("aria-pressed", "true");
});

test("a selected unbooked Stay keeps Not booked open, and Find Stays goes once a Stay is booked", async ({ page }) => {
  await seed({ canal: { booked: true } });
  await open(page);
  await panel(page).getByText("Not booked (2)").click();
  await row(page, "The Savoy").click();
  await page.getByRole("button", { name: "Close" }).click();
  // The panel is rebuilt after Add Place; the Stay the minutes are from is still in view, not folded away.
  await page.getByRole("button", { name: "Add Place" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(row(page, "The Savoy")).toBeVisible();
  await expect(row(page, "The Savoy")).toHaveAttribute("aria-pressed", "true");

  await pin(page, "Siberië").click();
  await expect(page.getByRole("heading", { name: "Siberië" })).toBeVisible();
  await expect(page.getByText("Find Stays near here")).toHaveCount(0);
});
