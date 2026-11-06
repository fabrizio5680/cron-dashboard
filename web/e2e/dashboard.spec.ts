import { expect, test, type Page } from "@playwright/test";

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

async function seedAdminJobs() {
  await reseed();
  await seedJob(JOB_A, "Job A", "2026-11-05T09:00:00Z", "success");
  await seedJob(JOB_B, "Job B", "2026-11-06T09:00:00Z", "success");
}

async function seedJob(slug: string, name: string, iso: string, status: string) {
  const res = await fetch(`${FS}/categories?documentId=${slug}`, {
    method: "POST",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({
      fields: {
        name: { stringValue: name },
        lastPostAt: { timestampValue: iso },
        lastStatus: { stringValue: status },
        lastTitle: { stringValue: `latest of ${name}` },
      },
    }),
  });
  expect(res.ok).toBe(true);
}

test("owner sees the Dashboard at /: one card per Job, trouble first, Stale marked, linking to the Job page", async ({ page }) => {
  await reseed();
  const day = 24 * 3600 * 1000;
  await seedJob(JOB_A, "Job A", new Date(Date.now() - 10 * day).toISOString(), "fail");
  await seedJob(JOB_B, "Job B", new Date(Date.now() - day).toISOString(), "success");
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Job A" })).toHaveCount(0); // gated before sign-in
  await signIn(page);

  const cardA = page.getByRole("link", { name: "Job A" });
  const cardB = page.getByRole("link", { name: "Job B" });
  await expect(cardB).toBeVisible({ timeout: 30_000 });
  // Rack order (design brief): fail, warning, Stale, then healthy; newest first within a group.
  await expect(page.getByRole("link").filter({ hasText: /^Job / }).first()).toHaveAccessibleName("Job A");
  await expect(cardB).toHaveAttribute("href", `/job/?j=${JOB_B}`);
  await expect(cardA).toContainText("fail");
  await expect(cardA).toContainText("latest of Job A");
  await expect(cardA).toContainText("Stale");
  await expect(cardB).not.toContainText("Stale");
  await expect(page.getByRole("link", { name: /admin/i })).toHaveAttribute("href", "/admin/");
});

test("Job page: latest Post by default, sidebar and menu navigate via the URL, raw HTML not rendered", async ({ page }) => {
  await reseed();
  await seedJob(JOB_A, "Job A", "2026-11-05T09:00:00Z", "success");
  await seedJob(JOB_B, "Job B", "2026-11-06T09:00:00Z", "success");
  await seedPost(JOB_A, "2026-11-05T10:00:00Z", "Rich A");
  await fetch(`${FS}/categories/${JOB_A}/posts/2026-11-05T10:00:00Z?updateMask.fieldPaths=output`, {
    method: "PATCH",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { output: { stringValue: "**bold** <b id=raw>raw</b> [site](https://example.com)" } } }),
  });
  await page.goto("/");
  await signIn(page);
  await expect(page.getByRole("link", { name: "Job A" })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("link", { name: "Job A" }).click();

  const post = page.locator("article");
  await expect(post.getByRole("heading", { name: "Rich A" })).toBeVisible({ timeout: 30_000 });
  await expect(post.locator("strong")).toHaveText("bold");
  await expect(post.locator("#raw")).toHaveCount(0);
  await expect(post.getByRole("link", { name: "site" })).toHaveAttribute("rel", "noopener noreferrer");
  await expect(post.getByRole("link", { name: "site" })).toHaveAttribute("target", "_blank");

  const sidebar = page.getByRole("complementary", { name: "History" });
  await expect(sidebar.getByRole("link")).toHaveCount(3);
  await expect(sidebar.getByRole("link").first()).toHaveAttribute("aria-current", "true");
  await sidebar.getByRole("link", { name: /Oldest A/ }).click();
  await expect(page).toHaveURL(/p=2026-11-04T09%3A00%3A00Z/);
  await expect(post.getByRole("heading", { name: "Oldest A" })).toBeVisible();
  await page.reload();
  await expect(post.getByRole("heading", { name: "Oldest A" })).toBeVisible({ timeout: 30_000 });
  await page.goBack();
  await expect(post.getByRole("heading", { name: "Rich A" })).toBeVisible({ timeout: 30_000 });

  await fetch(`${FS}/categories/${JOB_B}/posts/2026-11-06T09:00:00Z?updateMask.fieldPaths=output&updateMask.fieldPaths=format`, {
    method: "PATCH",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { output: { stringValue: "line1\n**not bold**" }, format: { stringValue: "text" } } }),
  });
  await page.getByRole("navigation", { name: "Jobs" }).getByRole("link", { name: "Job B" }).click();
  await expect(post.getByRole("heading", { name: "Newer B" })).toBeVisible();
  await expect(post.locator("pre")).toHaveText("line1\n**not bold**");
  await expect(post.locator("strong")).toHaveCount(0);

  await page.goto(`/job/?j=${JOB_A}&p=1999-01-01T00:00:00Z`);
  await expect(page.getByText(/Post .* not found/)).toBeVisible({ timeout: 30_000 });
  await page.goto("/job/?j=no-such-job");
  await expect(page.getByText(/Unknown job/)).toBeVisible({ timeout: 30_000 });
});

test("Job page: Load more pages 30 at a time; a Job without Posts says so", async ({ page }) => {
  await reseed();
  await seedJob(JOB_A, "Job A", "2026-11-05T09:00:00Z", "success");
  await seedJob("empty-job", "Empty Job", "2026-11-01T09:00:00Z", "success");
  for (let d = 1; d <= 31; d++) await seedPost(JOB_A, `2026-10-${String(d).padStart(2, "0")}T09:00:00Z`, `Bulk ${d}`);
  await page.goto("/");
  await signIn(page);
  await expect(page.getByRole("link", { name: "Job A" })).toBeVisible({ timeout: 30_000 });
  await page.goto(`/job/?j=${JOB_A}`);
  const sidebar = page.getByRole("complementary", { name: "History" });
  await expect(sidebar.getByRole("link")).toHaveCount(30, { timeout: 30_000 });
  await page.getByRole("button", { name: "Load more" }).click();
  await expect(sidebar.getByRole("link")).toHaveCount(33);
  await expect(page.getByRole("button", { name: "Load more" })).toHaveCount(0);
  await page.goto("/job/?j=empty-job");
  await expect(page.getByText("No posts yet.")).toBeVisible({ timeout: 30_000 });
});

test("FireCMS at /admin: owner sees each job's posts, newest first, with editable title", async ({ page }) => {
  await seedAdminJobs();
  await page.goto("/admin");
  await signIn(page);

  await page.getByText("Job A", { exact: true }).filter({ visible: true }).first().click({ timeout: 30_000 });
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
  await seedAdminJobs();
  await page.goto("/admin");
  await signIn(page);

  await page.getByText("Job B", { exact: true }).filter({ visible: true }).first().click({ timeout: 30_000 });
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
  await expect(page.getByText("Job B", { exact: true }).filter({ visible: true }).first()).toBeVisible({ timeout: 30_000 });
  await page.evaluate((to) => {
    history.pushState({}, "", to);
    dispatchEvent(new PopStateEvent("popstate"));
  }, url.pathname + url.search + url.hash);
  const title2 = page.getByRole("textbox", { name: /Title/ });
  await expect(title2.or(missing).first()).toBeVisible({ timeout: 30_000 });
  await expect(missing).toHaveCount(0);
  await expect(title2).toHaveValue("Edited B");
});

test("FireCMS at /admin: a Job added to the Registry gets a collection after reload, no redeploy", async ({ page }) => {
  await seedAdminJobs();
  await page.goto("/admin");
  await signIn(page);
  await expect(page.getByText("Job A", { exact: true }).filter({ visible: true }).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Brand New Cron", { exact: true })).toHaveCount(0);

  await seedPost("brand-new-cron", "2026-11-06T10:00:00Z", "First run");
  await seedJob("brand-new-cron", "Brand New Cron", "2026-11-06T10:00:00Z", "success");
  await page.reload();
  await page.getByText("Brand New Cron", { exact: true }).filter({ visible: true }).first().click({ timeout: 30_000 });
  await expect(page.getByText("First run", { exact: true })).toBeVisible({ timeout: 30_000 });
});
