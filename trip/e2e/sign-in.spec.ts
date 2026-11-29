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
