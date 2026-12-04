import { expect, test, type Page } from "@playwright/test";
import { readDoc, readDocs, seedDoc, signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const MARCO = "marco@example.com";
const GREEN = "green";
const VIOLET = "violet";
const ORANGE = "orange";
const trip = (name: string, startDate: string, memberEmails: string[]) => ({
  name, startDate, endDate: startDate, timeZone: "Europe/Amsterdam", memberEmails, createdBy: memberEmails[0],
});

test.beforeEach(async () => {
  await wipe();
  await seedDoc("config/tripCreators", { emails: [ANA] });
  await seedDoc("trips/ams", trip("Amsterdam", "2027-05-01", [ANA, MARCO]));
  await seedDoc("trips/ams/interests/coffee", { name: "Coffeeshop", color: GREEN, addedBy: MARCO });
});

async function openInterests(page: Page) {
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  await page.getByRole("button", { name: "Trip menu" }).click();
  await page.getByRole("button", { name: "Interests" }).click();
}

const interests = async (tripId: string) => (await readDocs(`trips/${tripId}/interests`)).sort((a, b) => a.name.localeCompare(b.name));

test("a Member adds an Interest, which gets a colour that avoids a same-glyph clash, and names stay unique", async ({ page }) => {
  await openInterests(page);
  await page.getByLabel("New Interest").fill("Cinema");
  await page.getByRole("button", { name: "Add" }).click();
  await expect(page.getByRole("button", { name: "Cinema" })).toBeVisible();
  // Coffeeshop is green and also "C", so Cinema skips green.
  await expect.poll(() => interests("ams")).toMatchObject([{ name: "Cinema", color: ORANGE, addedBy: ANA }, { name: "Coffeeshop" }]);
  const [cinema] = await interests("ams");
  expect(typeof cinema.addedAt).toBe("string");
  expect(cinema).not.toHaveProperty("editedBy");

  await page.getByLabel("New Interest").fill("  cinema ");
  await page.getByRole("button", { name: "Add" }).click();
  await expect(page.getByRole("alert")).toHaveText("There is already an Interest named Cinema");
  expect(await interests("ams")).toHaveLength(2);
});

test("a Member renames an Interest and changes its colour, warned about a clash", async ({ page }) => {
  await seedDoc("trips/ams/interests/cine", { name: "Cinema", color: VIOLET, addedBy: ANA });
  await openInterests(page);
  await page.getByRole("button", { name: "Cinema" }).click();
  await expect(page.getByText("Added by ana")).toBeVisible();

  await page.getByRole("radio", { name: GREEN }).check();
  await expect(page.getByText("Looks the same as Coffeeshop")).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill("coffeeshop");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert")).toHaveText("There is already an Interest named Coffeeshop");

  await page.getByLabel("Name", { exact: true }).fill("Museum");
  await expect(page.getByText("Looks the same as")).toHaveCount(0);
  await page.getByRole("radio", { name: ORANGE }).check();
  await page.getByRole("button", { name: "Save" }).click();
  await expect.poll(() => readDoc("trips/ams/interests/cine")).toMatchObject({ name: "Museum", color: ORANGE, addedBy: ANA, editedBy: ANA });
  expect(typeof (await readDoc("trips/ams/interests/cine"))!.editedAt).toBe("string");

  await page.getByRole("button", { name: "Museum" }).click();
  await expect(page.getByText("Added by ana · edited by ana, just now")).toBeVisible();
});

test("a Member gives an Interest a Pictogram, warned when colour and Pictogram match another, and can take it off again", async ({ page }) => {
  await seedDoc("trips/ams/interests/coffee", { name: "Coffeeshop", color: GREEN, pictogram: "cup", addedBy: MARCO });
  await seedDoc("trips/ams/interests/cine", { name: "Cinema", color: VIOLET, addedBy: ANA });
  await seedDoc("trips/ams/places/rialto", { name: "Rialto", interestId: "cine", position: { lat: 52.35, lng: 4.89 }, positionSource: "member" });
  await openInterests(page);
  // The Interest list draws Coffeeshop's Pictogram where the initials would be.
  await expect(page.getByRole("listitem").filter({ hasText: "Coffeeshop" }).locator(".pictogram")).toBeVisible();
  await page.getByRole("button", { name: "Cinema" }).click();
  await expect(page.getByRole("radio", { name: "None (initials)" })).toBeChecked();

  await page.getByRole("radio", { name: "cup" }).check();
  await expect(page.getByText("Looks the same as")).toHaveCount(0);
  await page.getByRole("radio", { name: GREEN }).check();
  await expect(page.getByText("Looks the same as Coffeeshop")).toBeVisible();
  await page.getByRole("radio", { name: "music" }).check();
  await expect(page.getByText("Looks the same as")).toHaveCount(0);
  await page.getByRole("button", { name: "Save" }).click();
  await expect.poll(() => readDoc("trips/ams/interests/cine")).toMatchObject({ name: "Cinema", color: GREEN, pictogram: "music" });
  await expect(page.getByRole("button", { name: "Pin: Rialto" }).locator(".pictogram")).toBeVisible();

  await page.getByRole("button", { name: "Cinema" }).click();
  await page.getByRole("radio", { name: "None (initials)" }).check();
  await page.getByRole("button", { name: "Save" }).click();
  await expect.poll(() => readDoc("trips/ams/interests/cine")).not.toHaveProperty("pictogram");
});

test("choosing a Pictogram that clashes moves the suggested colour, until the Member picks a colour", async ({ page }) => {
  await seedDoc("trips/ams/interests/coffee", { name: "Coffeeshop", color: GREEN, pictogram: "cup", addedBy: MARCO });
  await seedDoc("trips/ams/interests/tea", { name: "Tea", color: GREEN, addedBy: ANA });
  await openInterests(page);
  await page.getByRole("button", { name: "Tea" }).click();
  await page.getByRole("radio", { name: "cup" }).check();
  await expect(page.getByRole("radio", { name: ORANGE })).toBeChecked();
  await expect(page.getByText("Looks the same as")).toHaveCount(0);
});

test("an Interest that Places use can't be deleted; an unused one can", async ({ page }) => {
  await seedDoc("trips/ams/interests/cine", { name: "Cinema", color: VIOLET, addedBy: ANA });
  for (const p of ["a", "b", "c"]) await seedDoc(`trips/ams/places/${p}`, { name: p, interestId: "coffee" });
  await openInterests(page);

  await page.getByRole("button", { name: "Coffeeshop" }).click();
  await expect(page.getByText("Added by marco")).toBeVisible();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("alert")).toHaveText("3 Places use this, so move them first");
  await page.getByRole("button", { name: "Cancel" }).click();

  await page.getByRole("button", { name: "Cinema" }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("button", { name: "Cinema" })).toHaveCount(0);
  await expect.poll(() => readDoc("trips/ams/interests/cine")).toBeNull();
  expect(await readDoc("trips/ams/interests/coffee")).toMatchObject({ name: "Coffeeshop" });
});

test("creating a Trip copies Interests from an earlier Trip as fresh docs, keeping colours and Pictograms", async ({ page }) => {
  await seedDoc("trips/ams/interests/smoke", { name: "Smoker-friendly bar", color: ORANGE, pictogram: "glass", addedBy: MARCO });
  await page.goto("/");
  await signIn(page, ANA);
  await page.getByRole("button", { name: "New Trip" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Utrecht");
  await page.getByLabel("Start date").fill("2027-08-01");
  await page.getByLabel("End date").fill("2027-08-03");
  await page.getByLabel("Copy Interests from").selectOption("Amsterdam");
  await page.getByRole("button", { name: "Create Trip" }).click();
  await expect(page.getByRole("heading", { name: "Utrecht" })).toBeVisible();

  const id = page.url().split("/").pop()!;
  const copies = await interests(id);
  expect(copies).toMatchObject([
    { name: "Coffeeshop", color: GREEN, addedBy: ANA },
    { name: "Smoker-friendly bar", color: ORANGE, pictogram: "glass", addedBy: ANA },
  ]);
  expect(copies[0]).not.toHaveProperty("pictogram");
  expect(copies.map((c) => c.id)).not.toContain("coffee");
  expect(copies[0]).not.toHaveProperty("editedBy");
  expect(await interests("ams")).toHaveLength(2);
});

test("when copying Interests fails after the Trip is created, a resubmit retries the copy without a second Trip", async ({ page }) => {
  await page.goto("/");
  await signIn(page, ANA);
  await page.getByRole("button", { name: "New Trip" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Utrecht");
  await page.getByLabel("Start date").fill("2027-08-01");
  await page.getByLabel("End date").fill("2027-08-03");
  await page.getByLabel("Copy Interests from").selectOption("Amsterdam");
  // Ana loses the source Trip, so the copy's read is denied after the create succeeds.
  await seedDoc("trips/ams", trip("Amsterdam", "2027-05-01", [MARCO]));
  await page.getByRole("button", { name: "Create Trip" }).click();
  await expect(page.getByRole("alert")).toContainText("copying Interests failed");
  const utrechts = async () => (await readDocs("trips")).filter((t) => t.name === "Utrecht");
  await expect.poll(async () => (await utrechts()).length).toBe(1);

  await seedDoc("trips/ams", trip("Amsterdam", "2027-05-01", [ANA, MARCO]));
  await page.getByRole("button", { name: "Create Trip" }).click();
  await expect(page.getByRole("heading", { name: "Utrecht" })).toBeVisible();
  const created = await utrechts();
  expect(created.map((t) => t.id)).toEqual([page.url().split("/").pop()]);
  expect(await interests(created[0].id)).toMatchObject([{ name: "Coffeeshop", color: GREEN, addedBy: ANA }]);
});

test("after a failed copy, Cancel forgets the created Trip, so the next New Trip creates its own", async ({ page }) => {
  await page.goto("/");
  await signIn(page, ANA);
  await page.getByRole("button", { name: "New Trip" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Utrecht");
  await page.getByLabel("Start date").fill("2027-08-01");
  await page.getByLabel("End date").fill("2027-08-03");
  await page.getByLabel("Copy Interests from").selectOption("Amsterdam");
  await seedDoc("trips/ams", trip("Amsterdam", "2027-05-01", [MARCO]));
  await page.getByRole("button", { name: "Create Trip" }).click();
  // A resubmit retries only the copy, so the alert says edits to the name and dates won't be saved.
  await expect(page.getByRole("alert")).toContainText("name and dates stay as first submitted");
  await page.getByRole("button", { name: "Cancel" }).click();

  await page.getByRole("button", { name: "New Trip" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Paris");
  await page.getByLabel("Start date").fill("2027-09-01");
  await page.getByLabel("End date").fill("2027-09-03");
  await page.getByRole("button", { name: "Create Trip" }).click();
  await expect(page.getByRole("heading", { name: "Paris" })).toBeVisible();
  const paris = (await readDocs("trips")).filter((t) => t.name === "Paris");
  expect(paris.map((t) => t.id)).toEqual([page.url().split("/").pop()]);
});
