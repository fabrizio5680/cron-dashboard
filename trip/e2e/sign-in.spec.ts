import { expect, test } from "@playwright/test";
import { seedTrip, signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

test("a Member signs in with Google, sees an empty Trip list, and signs out", async ({ page }) => {
  await wipe();
  // Someone else's Trip must not leak into this Member's list.
  await seedTrip("someone-elses", "Lisbon", ["marco@example.com"]);

  await page.goto("/");
  await signIn(page, "ana@example.com");
  await expect(page.getByText("No Trips yet")).toBeVisible();
  await expect(page.getByText("ana@example.com")).toBeVisible();
  await expect(page.getByText("Lisbon")).toHaveCount(0);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: /google/i })).toBeVisible();
  await expect(page.getByText("No Trips yet")).toHaveCount(0);
});

test("in the installed app, sign-in redirects to Google and back instead of opening a popup", async ({ page }) => {
  await wipe();
  // Emulate display-mode: standalone (Playwright's emulateMedia has no display-mode).
  await page.addInitScript(() => {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (q: string) =>
      /display-mode:\s*standalone/.test(q) ? ({ ...real(q), matches: true, media: q } as MediaQueryList) : real(q);
  });
  await page.goto("/");
  let popup = false;
  page.on("popup", () => (popup = true));

  await page.getByRole("button", { name: /google/i }).click();
  // The page itself goes to the Auth emulator's sign-in widget.
  await expect(async () => {
    await page.locator("#add-account-button").click();
    await expect(page.locator("#email-input")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.locator("#email-input").fill("ana@example.com");
  await page.locator("#sign-in").click();

  await expect(page).toHaveURL("/");
  await expect(page.getByText("No Trips yet")).toBeVisible();
  await expect(page.getByText("ana@example.com")).toBeVisible();
  expect(popup).toBe(false);
});
