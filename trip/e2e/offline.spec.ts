import { expect, test, type Page } from "@playwright/test";
import { E2E_FIXTURES } from "../src/google/e2e-fixtures";
import { readDoc, seedDoc, signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const [ROOKIES] = E2E_FIXTURES.places;
const SAVOY = E2E_FIXTURES.places.find((p) => p.id === "g-savoy")!;
const OWNER = { Authorization: "Bearer owner" };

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

async function editNoteOffline(page: Page, note: string) {
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  const row = page.getByRole("region", { name: "Places" }).getByRole("button", { name: /Rookies/ });
  await expect(row).toBeVisible();
  await page.context().setOffline(true);
  await expect(page.getByRole("status").filter({ hasText: /^Offline$/ })).toBeVisible();
  await row.click();
  await page.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Note").fill(note);
  await page.getByRole("button", { name: "Save" }).click();
  // The form closes without waiting for the server, and the row says the edit hasn't reached it.
  await expect(page.getByRole("form", { name: "Edit Rookies" })).toHaveCount(0);
  await expect(row).toContainText("not synced");
  return row;
}

test("an edit saved offline closes the form, shows not synced, and syncs once online", async ({ page }) => {
  const row = await editNoteOffline(page, "Upstairs");
  expect((await readDoc("trips/ams/places/p1"))?.note).toBe("");

  await page.context().setOffline(false);
  await expect(page.getByRole("status").filter({ hasText: /^Offline$/ })).toHaveCount(0);
  await expect(row).not.toContainText("not synced", { timeout: 20_000 });
  await expect.poll(() => readDoc("trips/ams/places/p1")).toMatchObject({ note: "Upstairs", editedBy: ANA });
});

test("a queued edit to a Place deleted meanwhile names it in a toast once online", async ({ page }) => {
  await editNoteOffline(page, "Upstairs");
  const del = await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/cron-dashboard-fb5680/databases/trip-map/documents/trips/ams/places/p1`, {
    method: "DELETE", headers: OWNER,
  });
  expect(del.ok).toBe(true);

  await page.context().setOffline(false);
  await expect(page.getByText(/^Couldn't sync your edit to Rookies: /)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("region", { name: "Places" })).toHaveCount(0);
  expect(await readDoc("trips/ams/places/p1")).toBeNull();
});

test("a Stay edited offline shows not synced in Compare Stays, and syncs once online", async ({ page }) => {
  await seedDoc("trips/ams/stays/s1", {
    name: "The Savoy", note: "", precision: "exact", position: SAVOY.location, positionSource: "member", addedBy: ANA,
  });
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  const compare = page.getByRole("region", { name: "Compare Stays" });
  await expect(compare).toContainText("The Savoy");
  await page.context().setOffline(true);
  await expect(page.getByRole("status").filter({ hasText: /^Offline$/ })).toBeVisible();
  await page.getByRole("button", { name: "Pin: The Savoy" }).click();
  await page.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Note").fill("Ask for a canal view");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("form", { name: "Edit The Savoy" })).toHaveCount(0);
  await expect(compare).toContainText("not synced");
  expect((await readDoc("trips/ams/stays/s1"))?.note).toBe("");

  await page.context().setOffline(false);
  await expect(compare).not.toContainText("not synced", { timeout: 20_000 });
  await expect.poll(() => readDoc("trips/ams/stays/s1")).toMatchObject({ note: "Ask for a canal view", editedBy: ANA });
});
