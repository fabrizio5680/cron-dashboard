import { expect, test, type Page } from "@playwright/test";
import { signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

// Chromium may or may not have offered its own install prompt by then, so the test fires one the way the browser would.
const offerInstall = (page: Page) =>
  page.evaluate(() => dispatchEvent(Object.assign(new Event("beforeinstallprompt"), { prompt: async () => {} })));

test("a browser tab offers Install app next to Sign out", async ({ page }) => {
  await wipe();
  await page.goto("/");
  await signIn(page, "ana@example.com");
  await expect(page.getByText("No Trips yet")).toBeVisible();
  await offerInstall(page);
  await expect(page.getByRole("button", { name: "Install app" })).toBeVisible();
});

test("the installed app hides Install app", async ({ page }) => {
  await wipe();
  // Sign in in a tab (the installed app would redirect), then reopen as installed; the session persists.
  await page.goto("/");
  await signIn(page, "ana@example.com");
  await expect(page.getByText("No Trips yet")).toBeVisible();
  // Emulate display-mode: standalone (Playwright's emulateMedia has no display-mode).
  await page.addInitScript(() => {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (q: string) =>
      /display-mode:\s*standalone/.test(q) ? ({ ...real(q), matches: true, media: q } as MediaQueryList) : real(q);
  });
  await page.reload();
  await expect(page.getByText("No Trips yet")).toBeVisible();

  await offerInstall(page);
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Install app" })).toHaveCount(0);
});

test.describe("on an iPhone", () => {
  test.use({
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  });

  test("Install app shows how to add the app to the Home Screen", async ({ page }) => {
    await wipe();
    // iOS Safari has neither of Chromium's install paths; the capture listener runs before the app's.
    await page.addInitScript(() => {
      delete (Navigator.prototype as { install?: unknown }).install;
      addEventListener("beforeinstallprompt", (e) => e.stopImmediatePropagation(), true);
    });
    await page.goto("/");
    await signIn(page, "ana@example.com");
    await page.getByRole("button", { name: "Install app" }).click();
    const hint = page.getByRole("dialog", { name: "Install app" });
    await expect(hint).toContainText("Tap Share, then Add to Home Screen");
    await hint.getByRole("button", { name: "OK" }).click();
    await expect(hint).toHaveCount(0);
  });
});
