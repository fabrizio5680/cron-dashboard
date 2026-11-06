import { expect, test } from "@playwright/test";

test("signed-out visitor sees the Google sign-in prompt, not the dashboard", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: /google/i })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Posts")).toHaveCount(0);
});
