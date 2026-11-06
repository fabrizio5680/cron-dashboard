import { expect, test, type Locator, type Page } from "@playwright/test";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");
// Both tests reseed the same emulator DB.
test.describe.configure({ mode: "serial" });

import { OWNER_EMAIL } from "../src/firebase";

const PROJECT = "cron-dashboard-fb5680";
const FS = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${PROJECT}/databases/(default)/documents`;

async function seedPost(job: string, ts: string, title: string, status = "success") {
  // "Bearer owner" bypasses rules, as the agent's Admin SDK does.
  const res = await fetch(`${FS}/categories/${job}/posts?documentId=${ts}`, {
    method: "POST",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({
      fields: {
        title: { stringValue: title },
        category: { stringValue: job },
        timestamp: { stringValue: ts },
        status: { stringValue: status },
        output: { stringValue: `output of ${title}` },
        duration: { integerValue: "3" },
      },
    }),
  });
  expect(res.ok).toBe(true);
}

async function reseed() {
  const wipe = await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });
  expect(wipe.ok).toBe(true);
  await seedPost("job-a", "2026-11-05T09:00:00Z", "Older A");
  await seedPost("job-a", "2026-11-04T09:00:00Z", "Oldest A", "fail");
  await seedPost("job-b", "2026-11-06T09:00:00Z", "Newer B");
}

async function signIn(page: Page) {
  const popupPromise = page.waitForEvent("popup");
  await page.getByRole("button", { name: /google/i }).click();
  const popup = await popupPromise;
  // Emulator widget binds its click handlers after load; retry until the form opens.
  await expect(async () => {
    await popup.locator("#add-account-button").click();
    await expect(popup.locator("#email-input")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await popup.locator("#email-input").fill(OWNER_EMAIL);
  await popup.locator("#sign-in").click();
}

test("owner sees the blog at / grouped by category, newest first, with status and output", async ({ page }) => {
  await reseed();
  await page.goto("/");
  await signIn(page);

  const catB = page.getByRole("heading", { name: "job-b" });
  const catA = page.getByRole("heading", { name: "job-a" });
  await expect(catB).toBeVisible({ timeout: 30_000 });
  const y = async (l: Locator) => (await l.boundingBox())!.y;
  expect(await y(catB)).toBeLessThan(await y(catA));
  const older = page.getByRole("heading", { name: "Older A" });
  const oldest = page.getByRole("heading", { name: "Oldest A" });
  expect(await y(older)).toBeLessThan(await y(oldest));
  await expect(page.getByText("output of Oldest A")).toBeVisible();
  await expect(page.locator("article", { hasText: "Oldest A" }).getByText("fail")).toBeVisible();
  await expect(page.getByRole("link", { name: /admin/i })).toHaveAttribute("href", "/admin/");
});

test("FireCMS at /admin: owner sees posts from all categories, newest first, with editable title", async ({ page }) => {
  await reseed();
  await page.goto("/admin");
  await signIn(page);

  await page.getByText("Posts", { exact: true }).filter({ visible: true }).first().click({ timeout: 30_000 });
  const newer = page.getByText("Newer B", { exact: true });
  const older = page.getByText("Older A", { exact: true });
  await expect(newer).toBeVisible({ timeout: 30_000 });
  await expect(older).toBeVisible();
  expect((await newer.boundingBox())!.y).toBeLessThan((await older.boundingBox())!.y);

  // Clicking the title cell opens FireCMS's inline editor for it.
  await newer.click();
  const editor = page.getByRole("textbox").filter({ visible: true }).first();
  await expect(editor).toHaveValue("Newer B");
  await expect(editor).toBeEditable();
});
