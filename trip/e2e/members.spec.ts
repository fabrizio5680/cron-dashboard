import { expect, test, type Page } from "@playwright/test";
import { readDoc, seedDoc, signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const MARCO = "marco@example.com";
const BEA = "bea@example.com";

test.beforeEach(async () => {
  await wipe();
  await seedDoc("trips/ams", {
    name: "Amsterdam", startDate: "2027-05-01", endDate: "2027-05-04", timeZone: "Europe/Amsterdam", memberEmails: [ANA, MARCO], createdBy: ANA,
  });
});

async function openMembers(page: Page, email: string) {
  await page.goto("/trips/ams");
  await signIn(page, email);
  await page.getByRole("button", { name: "Trip menu" }).click();
  await page.getByRole("button", { name: "Members" }).click();
}

const members = async () => (await readDoc("trips/ams"))!.memberEmails;

test("any Member adds a normalised email and copies the invite link; the invitee then finds the Trip", async ({ page, context, browser }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openMembers(page, MARCO);
  const sheet = page.getByRole("region", { name: "Members" });
  await expect(sheet.getByRole("listitem")).toHaveText([`${ANA} (creator)`, MARCO]);
  // A non-creator removes no one.
  await expect(sheet.getByRole("button", { name: /^Remove/ })).toHaveCount(0);

  await sheet.getByLabel("Add by email").fill("bea@example");
  await sheet.getByRole("button", { name: "Add" }).click();
  await expect(sheet.getByRole("alert")).toHaveText("That doesn't look like an email address");
  await sheet.getByLabel("Add by email").fill(" Marco@Example.com ");
  await sheet.getByRole("button", { name: "Add" }).click();
  await expect(sheet.getByRole("alert")).toHaveText(`${MARCO} is already a Member`);

  await sheet.getByLabel("Add by email").fill("  Bea@Example.COM ");
  await sheet.getByRole("button", { name: "Add" }).click();
  await expect(sheet.getByRole("listitem")).toHaveText([`${ANA} (creator)`, MARCO, BEA]);
  await expect.poll(members).toEqual([ANA, MARCO, BEA]);

  await sheet.getByRole("button", { name: "Copy invite link" }).click();
  await expect(sheet.getByRole("status")).toHaveText("Invite link copied");
  const invite = await page.evaluate(() => navigator.clipboard.readText());
  expect(invite).toContain("Amsterdam");
  expect(invite).toContain(BEA);
  const link = invite.match(/http\S+/)![0];
  expect(link).toMatch(/\/trips\/ams$/);

  // The invitee signs in with that account and sees the Trip in their list.
  const bea = await browser.newPage();
  await bea.goto(new URL("/", link).href);
  await signIn(bea, BEA);
  await expect(bea.getByRole("listitem").getByRole("link")).toHaveText(["Amsterdam"]);
  await bea.getByRole("link", { name: "Amsterdam" }).click();
  await expect(bea.getByRole("heading", { name: "Amsterdam" })).toBeVisible();
  await bea.close();
});

test("the creator removes a Member, is never offered Leave, and the departed Member's work shows (left)", async ({ page }) => {
  await seedDoc("trips/ams/interests/coffee", { name: "Coffeeshop", color: "#188038", addedBy: MARCO });
  await openMembers(page, ANA);
  const sheet = page.getByRole("region", { name: "Members" });
  await expect(sheet.getByRole("button", { name: `Remove ${ANA}` })).toHaveCount(0);
  await expect(sheet.getByRole("button", { name: "Leave Trip" })).toHaveCount(0);

  await sheet.getByRole("button", { name: `Remove ${MARCO}` }).click();
  await expect(sheet.getByRole("listitem")).toHaveText([`${ANA} (creator)`]);
  await expect.poll(members).toEqual([ANA]);

  await page.getByRole("button", { name: "Trip menu" }).click();
  await page.getByRole("button", { name: "Interests" }).click();
  await page.getByRole("button", { name: "Coffeeshop" }).click();
  await expect(page.getByText("Added by marco (left)")).toBeVisible();
});

test("a Member leaves after confirming and then sees the no-access screen", async ({ page }) => {
  await openMembers(page, MARCO);
  const sheet = page.getByRole("region", { name: "Members" });
  await sheet.getByRole("button", { name: "Leave Trip" }).click();
  await sheet.getByRole("button", { name: "Cancel" }).click();
  expect(await members()).toEqual([ANA, MARCO]);

  await sheet.getByRole("button", { name: "Leave Trip" }).click();
  await sheet.getByRole("button", { name: "Yes, leave" }).click();
  await expect(page.getByRole("heading", { name: "No access to this Trip" })).toBeVisible();
  await expect.poll(members).toEqual([ANA]);
});
