import { expect, test } from "@playwright/test";

for (const path of ["/", "/admin"]) {
  test(`signed-out visitor sees the Google sign-in prompt on ${path}, not posts`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("button", { name: /google/i })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Posts")).toHaveCount(0);
  });
}
