import { expect, test, type Page } from "@playwright/test";
import { readDoc, readDocs, seedDoc, signIn, tripIds, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const MARCO = "marco@example.com";
const trip = (name: string, startDate: string, memberEmails: string[], extra: object = {}) => ({
  name, startDate, endDate: startDate, timeZone: "Europe/Amsterdam", memberEmails, createdBy: memberEmails[0], ...extra,
});

test.beforeEach(async () => {
  await wipe();
  await seedDoc("config/tripCreators", { emails: [ANA] });
});

async function openMenuItem(page: Page, item: string) {
  await page.getByRole("button", { name: "Trip menu" }).click();
  await page.getByRole("button", { name: item }).click();
}

test("an allowlisted Member creates a Trip, lands on it, and finds it in the list sorted by start date", async ({ page }) => {
  await seedDoc("trips/porto", trip("Porto", "2027-01-10", [ANA]));
  await seedDoc("trips/rome", trip("Rome", "2027-09-01", [ANA]));
  await page.goto("/");
  await signIn(page, ANA);
  await expect(page.getByRole("listitem").getByRole("link")).toHaveText(["Porto", "Rome"]);

  await page.getByRole("button", { name: "New Trip" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Lisbon");
  await page.getByLabel("Start date").fill("2027-05-01");
  await page.getByLabel("End date").fill("2027-05-05");
  await page.getByLabel("Time zone").selectOption("Europe/Lisbon");
  await page.getByRole("button", { name: "Create Trip" }).click();

  await expect(page).toHaveURL(/\/trips\/[\w-]+$/);
  await expect(page.getByRole("heading", { name: "Lisbon" })).toBeVisible();
  const id = page.url().split("/").pop()!;
  const saved = await readDoc(`trips/${id}`);
  expect(saved).toMatchObject({
    name: "Lisbon", startDate: "2027-05-01", endDate: "2027-05-05", timeZone: "Europe/Lisbon", memberEmails: [ANA], createdBy: ANA,
  });
  expect(typeof saved!.createdAt).toBe("string");
  // No saved view and no Places: the map shows Europe.
  await expect(page.getByTestId("map")).toHaveText(/center 50,10 zoom 4/);

  await page.getByRole("link", { name: "Trips" }).click();
  await expect(page.getByRole("listitem").getByRole("link")).toHaveText(["Porto", "Lisbon", "Rome"]);
});

test("a name of only spaces is rejected, and no Trip is created", async ({ page }) => {
  await page.goto("/");
  await signIn(page, ANA);
  await page.getByRole("button", { name: "New Trip" }).click();
  await page.getByLabel("Name", { exact: true }).fill("   ");
  await page.getByLabel("Start date").fill("2027-05-01");
  await page.getByLabel("End date").fill("2027-05-05");
  await page.getByRole("button", { name: "Create Trip" }).click();
  await expect(page.getByRole("alert")).toHaveText("Could not save: the name can't be blank");
  await expect(page).toHaveURL(/\/$/);
  expect(await readDocs("trips")).toEqual([]);
});

test("someone not on the allowlist gets no New Trip action", async ({ page }) => {
  await seedDoc("trips/porto", trip("Porto", "2027-01-10", [MARCO]));
  await page.goto("/");
  await signIn(page, MARCO);
  await expect(page.getByRole("listitem").getByRole("link")).toHaveText(["Porto"]);
  await expect(page.getByRole("button", { name: "New Trip" })).toHaveCount(0);
});

test("a Member edits the Trip settings and saves the view, and reopening uses it", async ({ page }) => {
  await seedDoc("trips/ams", trip("Amsterdam", "2027-05-01", [ANA, MARCO]));
  await page.goto("/trips/ams");
  await signIn(page, MARCO);
  await expect(page.getByRole("heading", { name: "Amsterdam" })).toBeVisible();

  await openMenuItem(page, "Trip settings");
  await page.getByLabel("Name", { exact: true }).fill("Amsterdam weekend");
  await page.getByLabel("End date").fill("2027-05-04");
  await page.getByLabel("Time zone").selectOption("Europe/Berlin");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Amsterdam weekend" })).toBeVisible();
  // The heading updates from the local write before the server has it, so poll the read-back.
  await expect.poll(() => readDoc("trips/ams")).toMatchObject({ name: "Amsterdam weekend", startDate: "2027-05-01", endDate: "2027-05-04", timeZone: "Europe/Berlin" });

  await page.getByRole("button", { name: "Zoom in" }).click();
  await openMenuItem(page, "Save this view");
  await expect(page.getByText("View saved")).toBeVisible();
  expect(await readDoc("trips/ams")).toMatchObject({ mapCenter: { lat: 50, lng: 10 }, mapZoom: 5 });

  await page.reload();
  await expect(page.getByTestId("map")).toHaveText(/center 50,10 zoom 5/);
});

test("with no saved view the map fits the Trip's Places", async ({ page }) => {
  await seedDoc("trips/ams", trip("Amsterdam", "2027-05-01", [ANA]));
  await seedDoc("trips/ams/places/a", { name: "Rookies", position: { lat: 52.36, lng: 4.88 } });
  await seedDoc("trips/ams/places/b", { name: "Siberië", position: { lat: 52.38, lng: 4.89 } });
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  await expect(page.getByTestId("map")).toHaveText(/bounds 52.36,4.88 52.38,4.89/);
});

test("only the creator deletes a Trip, after typing its name; children go first", async ({ page }) => {
  await seedDoc("trips/ams", trip("Amsterdam", "2027-05-01", [ANA, MARCO]));
  await seedDoc("trips/keep", trip("Keep me", "2027-06-01", [ANA]));
  for (const p of ["places/a", "places/b", "stays/s", "interests/i"]) await seedDoc(`trips/ams/${p}`, { name: p });

  await page.goto("/trips/ams");
  await signIn(page, MARCO);
  await page.getByRole("button", { name: "Trip menu" }).click();
  await expect(page.getByRole("button", { name: "Save this view" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete Trip" })).toHaveCount(0);
  await page.getByRole("button", { name: "Sign out" }).click();

  await signIn(page, ANA);
  await openMenuItem(page, "Delete Trip");
  const confirm = page.getByRole("button", { name: "Delete this Trip" });
  await page.getByLabel("Type the Trip name").fill("amsterdam");
  await expect(confirm).toBeDisabled();
  await page.getByLabel("Type the Trip name").fill("Amsterdam");
  await confirm.click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("listitem").getByRole("link")).toHaveText(["Keep me"]);
  expect(await tripIds()).toEqual(["keep"]);
  for (const p of ["places/a", "places/b", "stays/s", "interests/i"]) expect(await readDoc(`trips/ams/${p}`)).toBeNull();
});

test("a non-Member and a missing Trip get the same no-access screen; switching account lands on the Trip", async ({ page }) => {
  await seedDoc("trips/ams", trip("Amsterdam", "2027-05-01", [ANA]));
  // Signed out: sign-in comes first, then the Trip link is honoured.
  await page.goto("/trips/ams");
  await signIn(page, MARCO);
  const noAccess = page.getByRole("main");
  await expect(noAccess).toContainText("You're signed in as marco@example.com");
  await expect(noAccess).not.toContainText("Amsterdam");
  const shown = await noAccess.innerText();

  await page.goto("/trips/missing");
  await expect(noAccess).toContainText("You're signed in as marco@example.com");
  expect(await noAccess.innerText()).toBe(shown);
  await expect(page.getByRole("link", { name: "Your Trips" })).toHaveAttribute("href", "/");

  await page.goto("/trips/ams");
  await expect(noAccess).toContainText("You're signed in as marco@example.com");
  await expect(page.getByRole("button", { name: /google/i })).toHaveText("Switch Google account");
  await signIn(page, ANA);
  await expect(page.getByRole("heading", { name: "Amsterdam" })).toBeVisible();
});
