import { expect, test } from "@playwright/test";

test("manifest names the installable app", async ({ request }) => {
  const m = await (await request.get("/manifest.webmanifest")).json();
  expect(m).toMatchObject({ name: "Hermes Dashboard", short_name: "Hermes", display: "standalone", start_url: "/" });
  expect(m.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).toBe(true);
});

test("the service worker precaches the blog pages but not /admin", async ({ request }) => {
  const sw = await (await request.get("/sw.js")).text();
  expect(sw).toContain("job/index.html");
  expect(sw).not.toContain("admin/index.html");
});

test("after one online visit, / and /job/ open offline with the Offline banner", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // now controlled; runtime caches fill
  await expect(page.getByRole("button", { name: /google/i })).toBeVisible({ timeout: 30_000 });

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("button", { name: /google/i })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: /offline/i })).toBeVisible();
  await page.goto("/job/?j=anything");
  await expect(page.getByRole("status").filter({ hasText: /offline/i })).toBeVisible();
});
