import { expect, test, type Page } from "@playwright/test";
import { COMPARE } from "../src/google/e2e-fixtures";
import { readDoc, seedDoc, signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const MARCO = "marco@example.com";
const added = { addedBy: ANA, note: "", positionSource: "member" };

test.beforeEach(async () => {
  await wipe();
  await seedDoc("config/tripCreators", { emails: [ANA, MARCO] });
  await seedDoc("trips/ams", {
    name: "Amsterdam", startDate: "2027-05-01", endDate: "2027-05-04", timeZone: "Europe/Amsterdam",
    memberEmails: [ANA, MARCO], createdBy: ANA, mapCenter: { lat: 52.37, lng: 4.89 }, mapZoom: 14,
  });
  await seedDoc("trips/ams/interests/coffee", { name: "Coffeeshop", color: "#188038", addedBy: ANA });
  await seedDoc("trips/ams/places/rookies", { ...added, name: "Rookies", interestId: "coffee", position: COMPARE.places.rookies });
  await seedDoc("trips/ams/stays/east", { ...added, name: "Aunt's place", precision: "exact", position: COMPARE.stays.east });
});

const offline = (page: Page, on: boolean) => page.context().setOffline(on);
// A gated button keeps its name and adds why it is disabled.
const gated = (page: Page, name: string) => page.getByRole("button", { name: `${name} Needs signal`, exact: true });
const menu = async (page: Page, item: string) => {
  await page.getByRole("button", { name: "Trip menu" }).click();
  await page.getByRole("button", { name: item }).click();
};

test("offline, New Trip is disabled with Needs signal, and is enabled again once online", async ({ page }) => {
  await page.goto("/");
  await signIn(page, ANA);
  await expect(page.getByRole("button", { name: "New Trip" })).toBeEnabled();
  await offline(page, true);
  await expect(gated(page, "New Trip")).toBeDisabled();
  await offline(page, false);
  await page.getByRole("button", { name: "New Trip", exact: true }).click();
  await expect(page.getByRole("button", { name: "Create Trip", exact: true })).toBeEnabled();
});

test("offline, every action that needs signal is disabled with its label; online again they work", async ({ page }) => {
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  await expect(page.getByRole("button", { name: "Drag Rookies" })).toBeVisible();
  await offline(page, true);

  // Adding.
  await expect(page.getByRole("button", { name: "Add Place" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Add Stay" })).toBeDisabled();
  await expect(page.getByText("Adding needs signal")).toBeVisible();

  // A Place card: delete and the Google or map corrections. The pin can't be dragged.
  await expect(page.getByRole("button", { name: "Drag Rookies" })).toHaveCount(0);
  await page.getByRole("button", { name: "Pin: Rookies" }).click();
  for (const name of ["Delete", "Change place", "Move pin"]) await expect(gated(page, name)).toBeDisabled();
  await expect(page.getByRole("button", { name: "Edit" })).toBeEnabled(); // editing an existing Place still queues
  await page.getByRole("button", { name: "Close" }).click();

  // The menu: Trip settings and Delete Trip.
  await page.getByRole("button", { name: "Trip menu" }).click();
  await expect(gated(page, "Save this view")).toBeDisabled();
  await expect(gated(page, "Trip settings")).toBeDisabled();
  await expect(gated(page, "Delete Trip")).toBeDisabled();
  await page.getByRole("button", { name: "Members", exact: true }).click();

  // Members: add and remove.
  const sheet = page.getByRole("region", { name: "Members" });
  await expect(sheet.getByRole("button", { name: `Remove ${MARCO}: Needs signal` })).toBeDisabled();
  await expect(sheet.getByRole("button", { name: "Add Needs signal", exact: true })).toBeDisabled();

  // Interests: create and delete; rename still queues.
  await menu(page, "Interests");
  await expect(gated(page, "Add")).toBeDisabled();
  await page.getByRole("button", { name: "Coffeeshop" }).click();
  await expect(gated(page, "Delete")).toBeDisabled();
  await expect(page.getByRole("button", { name: "Save" })).toBeEnabled();
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Back" }).click();

  // Signal back: everything re-enables with no reload, and works.
  await offline(page, false);
  await expect(page.getByText("Adding needs signal")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Add Place" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Drag Rookies" })).toBeVisible();
  await menu(page, "Members");
  await page.getByRole("button", { name: `Remove ${MARCO}` }).click();
  await expect.poll(async () => (await readDoc("trips/ams"))!.memberEmails).toEqual([ANA]);
});

test("a flow opened online can't save once signal drops: Add Place, then Move pin", async ({ page }) => {
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  await page.getByRole("button", { name: "Add Place" }).click();
  await page.getByRole("button", { name: "Tap the map" }).click();
  await expect(page.getByRole("heading", { name: "New Place" })).toBeVisible();
  await offline(page, true);
  await expect(gated(page, "Save")).toBeDisabled();
  await page.getByRole("button", { name: "Cancel" }).click();

  // Move pin opened online: offline, a map tap no longer places it.
  await offline(page, false);
  await page.getByRole("button", { name: "Pin: Rookies" }).click();
  await page.getByRole("button", { name: "Move pin" }).click();
  await offline(page, true);
  await expect(page.getByRole("button", { name: "Tap the map" })).toHaveCount(0);
  await expect(page.getByText("Placing needs signal")).toBeVisible();
});

test("offline, Leave is disabled for a Member who isn't the creator", async ({ page }) => {
  await page.goto("/trips/ams");
  await signIn(page, MARCO);
  await menu(page, "Members");
  await offline(page, true);
  await expect(gated(page, "Leave Trip")).toBeDisabled();
  await offline(page, false);
  await expect(page.getByRole("button", { name: "Leave Trip", exact: true })).toBeEnabled();
});

const chip = (page: Page) => page.getByRole("region", { name: "Compare Stays" }).getByRole("button", { name: /🚆 Transit/ });
const picker = (page: Page) => page.getByRole("dialog", { name: "Transit departure" });
const label = (page: Page) => page.getByRole("img", { name: "Label on Rookies" });
async function depart(page: Page, weekday: string, time: string) {
  await chip(page).click();
  await picker(page).getByRole("button", { name: weekday, exact: true }).click();
  await picker(page).getByLabel("Time").selectOption(time);
  await picker(page).getByRole("button", { name: "Done" }).click();
}

test("offline, travel times not in session memory say they need signal; those in memory stay", async ({ page }) => {
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  await chip(page).click();
  await expect(label(page)).toHaveText("10′");
  await offline(page, true);

  // A departure never asked for: no minutes, and the reason.
  await depart(page, "Mon", "08:15");
  await expect(page.getByText("Travel times need signal")).toBeVisible();
  await expect(label(page)).toHaveCount(0);
  await expect(page.getByText(/times failed/)).toHaveCount(0);

  // Back to the departure already answered this session: its minutes come from memory.
  await depart(page, "Sat", "20:00");
  await expect(label(page)).toHaveText("10′");
  await expect(page.getByText("Travel times need signal")).toHaveCount(0);

  // Signal back: the new departure is asked for by itself.
  await depart(page, "Mon", "08:15");
  await expect(page.getByText("Travel times need signal")).toBeVisible();
  await offline(page, false);
  await expect(label(page)).toHaveText("10′");
  await expect(page.getByText("Travel times need signal")).toHaveCount(0);
});
