import { expect, test, type Page } from "@playwright/test";
import type { Mode } from "../src/google/adapter";
import { COMPARE } from "../src/google/e2e-fixtures";
import { readDoc, seedDoc, signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
// The fake Google (window.fakeGoogle, see src/main.tsx) counts matrix calls per mode and fails a mode on demand.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const added = { addedBy: ANA, note: "", positionSource: "member" };

// 2027-05-01 is a Saturday, so the default departure is Sat 20:00.
const AMS = {
  name: "Amsterdam", startDate: "2027-05-01", endDate: "2027-05-04", timeZone: "Europe/Amsterdam",
  memberEmails: [ANA], createdBy: ANA, mapCenter: { lat: 52.37, lng: 4.89 }, mapZoom: 14,
};

test.beforeEach(async () => {
  await wipe();
  await seedDoc("trips/ams", AMS);
  await seedDoc("trips/ams/interests/coffee", { name: "Coffeeshop", color: "#188038", addedBy: ANA });
  await seedDoc("trips/ams/places/rookies", { ...added, name: "Rookies", interestId: "coffee", position: COMPARE.places.rookies });
  await seedDoc("trips/ams/stays/east", { ...added, name: "Aunt's place", precision: "exact", position: COMPARE.stays.east });
});

type Fake = { calls: Record<Mode, number>; failing: Set<Mode>; paused: Set<Mode>; resume: () => void };
const calls = (page: Page) => page.evaluate(() => ({ ...(window as unknown as { fakeGoogle: Fake }).fakeGoogle.calls }));
const failTransit = (page: Page, on: boolean) =>
  page.evaluate((on) => {
    const { failing } = (window as unknown as { fakeGoogle: Fake }).fakeGoogle;
    if (on) failing.add("TRANSIT");
    else failing.delete("TRANSIT");
  }, on);

const panel = (page: Page) => page.getByRole("region", { name: "Compare Stays" });
const chip = (page: Page) => panel(page).getByRole("button", { name: /🚆 Transit/ });
const picker = (page: Page) => page.getByRole("dialog", { name: "Transit departure" });
const label = (page: Page) => page.getByRole("img", { name: "Label on Rookies" });

async function openTransit(page: Page) {
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  await chip(page).click();
  await expect(chip(page)).toHaveText("🚆 Transit · Sat 20:00 ▾");
  await expect(label(page)).toHaveText("10′");
}

async function pick(page: Page, weekday: string, time: string) {
  await chip(page).click();
  await picker(page).getByRole("button", { name: weekday, exact: true }).click();
  await picker(page).getByLabel("Time").selectOption(time);
}

test("a new departure reruns only the transit matrix, once, when the picker closes", async ({ page }) => {
  await openTransit(page);
  const before = await calls(page);
  expect(before.TRANSIT).toBe(1);

  await pick(page, "Mon", "08:15");
  await picker(page).getByLabel("Time").selectOption("08:30");
  expect(await calls(page)).toEqual(before); // nothing runs while the picker is open
  await picker(page).getByRole("button", { name: "Done" }).click();
  await expect(chip(page)).toHaveText("🚆 Transit · Mon 08:30 ▾");
  await expect(label(page)).toHaveText("10′");
  expect(await calls(page)).toEqual({ ...before, TRANSIT: 2 });

  // The Place card's transit column names the same departure.
  await page.getByRole("button", { name: "Pin: Rookies" }).click();
  await expect(page.getByRole("table").getByRole("columnheader", { name: /Transit/ })).toHaveText("🚆 Transit · Mon 08:30");
  await page.getByRole("button", { name: "Close" }).click();

  // Kept on this device across a reload, and never written to the Trip.
  await page.reload();
  await chip(page).click();
  await expect(chip(page)).toHaveText("🚆 Transit · Mon 08:30 ▾");
  expect(Object.keys((await readDoc("trips/ams"))!)).not.toContain("departure");

  // A fresh session: the saved Mon 08:30 runs once, Reset to default runs Sat 20:00 once, and going back to
  // either departure answers from the session memo.
  await chip(page).click();
  await picker(page).getByRole("button", { name: "Reset to default" }).click();
  await picker(page).getByRole("button", { name: "Done" }).click();
  await expect(chip(page)).toHaveText("🚆 Transit · Sat 20:00 ▾");
  await expect.poll(async () => (await calls(page)).TRANSIT).toBe(2);
  await pick(page, "Mon", "08:30");
  await picker(page).getByRole("button", { name: "Done" }).click();
  await pick(page, "Sat", "20:00");
  await picker(page).getByRole("button", { name: "Done" }).click();
  await expect(label(page)).toHaveText("10′");
  expect((await calls(page)).TRANSIT).toBe(2);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes("departure")))).toHaveLength(1);
  await chip(page).click();
  await picker(page).getByRole("button", { name: "Reset to default" }).click();
  await picker(page).getByRole("button", { name: "Done" }).click();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes("departure")))).toHaveLength(0);
});

test("while the transit matrix recomputes, the pin labels keep the old minutes, greyed as pending", async ({ page }) => {
  await openTransit(page);
  await expect(label(page)).not.toHaveAttribute("aria-busy", "true");
  await page.evaluate(() => (window as unknown as { fakeGoogle: Fake }).fakeGoogle.paused.add("TRANSIT"));
  await pick(page, "Tue", "09:00");
  await picker(page).getByRole("button", { name: "Done" }).click();
  await expect(label(page)).toHaveAttribute("aria-busy", "true");
  await expect(label(page)).toHaveText("10′");
  await expect(panel(page).getByRole("list")).toHaveAttribute("aria-busy", "true");

  await page.evaluate(() => (window as unknown as { fakeGoogle: Fake }).fakeGoogle.resume());
  await expect(label(page)).not.toHaveAttribute("aria-busy", "true");
  await expect(label(page)).toHaveText("10′");
});

test("a failed transit matrix keeps the old minutes with a retry note", async ({ page }) => {
  await openTransit(page);
  await failTransit(page, true);
  await pick(page, "Tue", "09:00");
  await picker(page).getByRole("button", { name: "Done" }).click();
  await expect(panel(page).getByRole("alert")).toContainText("Transit times failed, retry");
  await expect(label(page)).toHaveText("10′");

  await failTransit(page, false);
  const before = await calls(page);
  await panel(page).getByRole("button", { name: "retry" }).click();
  await expect(panel(page).getByRole("alert")).toHaveCount(0);
  expect((await calls(page)).TRANSIT).toBe(before.TRANSIT + 1);
});

test("a Stay whose times failed says they are unavailable instead of ranking at 0", async ({ page }) => {
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  await expect(label(page)).toHaveText(/′/);
  // Walking fails from now on, so a Stay added now never gets times.
  await page.evaluate(() => (window as unknown as { fakeGoogle: Fake }).fakeGoogle.failing.add("WALK"));
  await seedDoc("trips/ams/stays/canal", { ...added, name: "Canal flat", precision: "exact", position: COMPARE.stays.canal });
  const canal = panel(page).getByRole("listitem").filter({ hasText: "Canal flat" });
  // A failure (e.g. Google's quota), not "no route": the score is not shown at all.
  await expect(canal).toContainText("Times unavailable right now");
  await expect(canal).not.toContainText("0 of 1 within 15′");
  // The phone's one-line summary says the same once it is the Stay measured from.
  await canal.getByRole("button").click();
  await expect(page.locator(".peek-summary")).toHaveText("Canal flat · times unavailable · 🚶 Walk");
});

test("a start date past Google's 100-day transit window says the times are counted from today", async ({ page }) => {
  const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
  const startIn = (n: number) => seedDoc("trips/ams", { ...AMS, startDate: inDays(n), endDate: inDays(n + 3) });
  const note = panel(page).getByText(/Google plans transit only 100 days ahead/);
  await startIn(200);
  await page.goto("/trips/ams");
  await signIn(page, ANA);
  await chip(page).click();
  await expect(note).toBeVisible();
  await panel(page).getByRole("button", { name: "🚶 Walk" }).click();
  await expect(note).toHaveCount(0); // transit only

  await startIn(10);
  await page.reload();
  await chip(page).click();
  await expect(chip(page)).toHaveText(/▾/);
  await expect(note).toHaveCount(0);
});
