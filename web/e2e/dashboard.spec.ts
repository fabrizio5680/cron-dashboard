import { expect, test, type Locator, type Page } from "@playwright/test";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");
// Both tests reseed the same emulator DB.
test.describe.configure({ mode: "serial" });

import { OWNER_EMAIL } from "../src/firebase";

const [JOB_A, JOB_B] = ["ai-skills-top-10", "novos-course-alert"]; // real slugs from JOBS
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
  await seedPost(JOB_A, "2026-11-05T09:00:00Z", "Older A");
  await seedPost(JOB_A, "2026-11-04T09:00:00Z", "Oldest A", "fail");
  await seedPost(JOB_B, "2026-11-06T09:00:00Z", "Newer B");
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

  const catB = page.getByRole("heading", { name: JOB_B });
  const catA = page.getByRole("heading", { name: JOB_A });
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

test("FireCMS at /admin: owner sees each job's posts, newest first, with editable title", async ({ page }) => {
  await reseed();
  await page.goto("/admin");
  await signIn(page);

  await page.getByText(JOB_A, { exact: true }).filter({ visible: true }).first().click({ timeout: 30_000 });
  const older = page.getByText("Older A", { exact: true });
  const oldest = page.getByText("Oldest A", { exact: true });
  await expect(older).toBeVisible({ timeout: 30_000 });
  await expect(oldest).toBeVisible();
  expect((await older.boundingBox())!.y).toBeLessThan((await oldest.boundingBox())!.y);
  await expect(page.getByText("Newer B", { exact: true })).toHaveCount(0);

  // Clicking the title cell opens FireCMS's inline editor for it.
  await older.click();
  const editor = page.getByRole("textbox").filter({ visible: true }).first();
  await expect(editor).toHaveValue("Older A");
  await expect(editor).toBeEditable();
});

test("FireCMS at /admin: editing a post title in the form persists to Firestore", async ({ page }) => {
  await reseed();
  await page.goto("/admin");
  await signIn(page);

  await page.getByText(JOB_B, { exact: true }).filter({ visible: true }).first().click({ timeout: 30_000 });
  await expect(page.getByText("Newer B", { exact: true })).toBeVisible({ timeout: 30_000 });
  // The cell wrapper is aria-disabled (it is not itself editable), so force the click.
  await page.getByRole("button", { name: "edit 2026-11-06T09:00:00Z" }).getByRole("button", { name: "edit" }).click({ force: true });
  const missing = page.getByText("This entity does not exist in the database");
  const title = page.getByRole("textbox", { name: /Title/ });
  await expect(title.or(missing).first()).toBeVisible({ timeout: 15_000 });
  await expect(missing).toHaveCount(0);
  await expect(title).toHaveValue("Newer B");
  await title.fill("Edited B");
  await page.getByRole("button", { name: /^save$/i }).filter({ visible: true }).first().click();
  await expect(async () => {
    const r = await fetch(`${FS}/categories/${JOB_B}/posts/2026-11-06T09:00:00Z`, { headers: { Authorization: "Bearer owner" } });
    expect((await r.json()).fields.title.stringValue).toBe("Edited B");
  }).toPass({ timeout: 10_000 });

  // A reload must rebuild the form from the URL alone (colon ID included). The static test server
  // has no SPA rewrite (Hosting does), so load /admin fresh and route to the saved URL client-side.
  const url = new URL(page.url());
  await page.goto("/admin");
  await expect(page.getByText(JOB_B, { exact: true }).filter({ visible: true }).first()).toBeVisible({ timeout: 30_000 });
  await page.evaluate((to) => {
    history.pushState({}, "", to);
    dispatchEvent(new PopStateEvent("popstate"));
  }, url.pathname + url.search + url.hash);
  const title2 = page.getByRole("textbox", { name: /Title/ });
  await expect(title2.or(missing).first()).toBeVisible({ timeout: 30_000 });
  await expect(missing).toHaveCount(0);
  await expect(title2).toHaveValue("Edited B");
});
