import { expect, test } from "@playwright/test";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const PROJECT = "cron-dashboard-fb5680";
const FS = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${PROJECT}/databases/(default)/documents`;

async function seedPost(job: string, ts: string, title: string) {
  // "Bearer owner" bypasses rules, as the agent's Admin SDK does.
  const res = await fetch(`${FS}/categories/${job}/posts?documentId=${ts}`, {
    method: "POST",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({
      fields: {
        title: { stringValue: title },
        category: { stringValue: job },
        timestamp: { stringValue: ts },
        status: { stringValue: "success" },
        output: { stringValue: `output of ${title}` },
        duration: { integerValue: "3" },
      },
    }),
  });
  expect(res.ok).toBe(true);
}

test("owner signs in with Google and sees posts from all categories, newest first, with editable title", async ({ page }) => {
  await fetch(`${FS}`, { method: "DELETE", headers: { Authorization: "Bearer owner" } });
  await seedPost("job-a", "2026-11-05T09:00:00Z", "Older A");
  await seedPost("job-b", "2026-11-06T09:00:00Z", "Newer B");

  await page.goto("/");
  const popupPromise = page.waitForEvent("popup");
  await page.getByRole("button", { name: /google/i }).click();
  const popup = await popupPromise;
  // Emulator widget binds its click handlers after load; retry until the form opens.
  await expect(async () => {
    await popup.locator("#add-account-button").click();
    await expect(popup.locator("#email-input")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await popup.locator("#email-input").fill("fabrizio5680@gmail.com");
  await popup.locator("#sign-in").click();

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
