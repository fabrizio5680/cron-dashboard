import { readFileSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

// Runs against the production build in dist/, which registers the real service worker.

const workerReady = (page: Page) => page.evaluate(async () => !!(await navigator.serviceWorker.ready).active);
const controlled = (page: Page) => page.evaluate(() => !!navigator.serviceWorker.controller);

test("the manifest is served with the app's name, scope and colours", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.ok()).toBe(true);
  const manifest = await res.json();
  expect(manifest).toMatchObject({
    name: "Trip map",
    short_name: "Trips",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: "#ffffff",
    background_color: "#ffffff",
  });
  const sizes = manifest.icons.map((i: { sizes: string; purpose?: string }) => `${i.sizes} ${i.purpose ?? "any"}`);
  expect(sizes).toEqual(expect.arrayContaining(["192x192 any", "512x512 any", "512x512 maskable"]));
  for (const icon of manifest.icons) expect((await request.get(`/${icon.src}`)).ok()).toBe(true);
});

test("index.html links the manifest, the Home Screen icon and the theme colour", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "/apple-touch-icon.png");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#ffffff");
  expect((await page.request.get("/apple-touch-icon.png")).ok()).toBe(true);
});

test("after the first load the worker controls the page, and a reload with no signal still opens the app", async ({ page, context }) => {
  await page.goto("/");
  expect(await workerReady(page)).toBe(true);
  await page.reload();
  expect(await controlled(page)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Trip map" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
  // A deep link falls back to the cached index.html, as the hosting rewrite does online.
  await page.goto("/trips/anything");
  await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
  await context.setOffline(false);
});

test("a new build shows 'Update available' and reloads only when Reload is tapped", async ({ page }) => {
  await page.goto("/");
  expect(await workerReady(page)).toBe(true);
  await page.reload();
  expect(await controlled(page)).toBe(true);

  // A changed build: the same worker with different bytes, which the browser installs as an update. `vite preview`
  // reads dist/ on each request, so the next update check sees it.
  const swFile = new URL("../dist/sw.js", import.meta.url);
  const sw = readFileSync(swFile, "utf8");
  writeFileSync(swFile, `${sw}\n// next build\n`);
  try {
    await page.evaluate(() => ((window as unknown as { stillHere: boolean }).stillHere = true));
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update());

    const toast = page.getByRole("status").filter({ hasText: "Update available" });
    await expect(toast).toBeVisible();
    await page.waitForTimeout(1000); // nothing reloads by itself while the toast waits
    expect(await page.evaluate(() => (window as unknown as { stillHere?: boolean }).stillHere)).toBe(true);

    await Promise.all([page.waitForEvent("load"), toast.getByRole("button", { name: "Reload" }).click()]);
    expect(await page.evaluate(() => (window as unknown as { stillHere?: boolean }).stillHere)).toBeUndefined();
    await expect(toast).toHaveCount(0);
  } finally {
    writeFileSync(swFile, sw);
  }
});
