import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";

// Emulator helpers over REST. "Bearer owner" bypasses rules, as the Admin SDK does.
export const PROJECT = "cron-dashboard-fb5680";
const HOST = `http://${process.env.FIRESTORE_EMULATOR_HOST}`;
const DB = `projects/${PROJECT}/databases/trip-map`;
export const FS = `${HOST}/v1/${DB}/documents`;
const OWNER = { Authorization: "Bearer owner", "Content-Type": "application/json" };

// firebase.json lists two databases, and the emulator then loads no rules at all (allow-all).
// So load trip.rules onto `trip-map` here, and prove they are enforced before any test runs.
export async function loadTripRules() {
  const content = readFileSync(new URL("../../firebase/trip.rules", import.meta.url), "utf8");
  const put = await fetch(`${HOST}/emulator/v1/${DB}:securityRules`, {
    method: "PUT",
    body: JSON.stringify({ rules: { files: [{ content }] } }),
  });
  if (!put.ok) throw new Error(`loading trip.rules failed: ${put.status} ${await put.text()}`);
  const anon = await fetch(`${FS}/trips/rules-probe`);
  if (anon.status !== 403) throw new Error(`trip.rules not enforced on trip-map: anonymous read got ${anon.status}`);
}

export async function wipe() {
  expect((await fetch(`${HOST}/emulator/v1/${DB}/documents`, { method: "DELETE" })).ok).toBe(true);
}

export async function seedTrip(id: string, name: string, memberEmails: string[]) {
  const fields = {
    name: { stringValue: name },
    memberEmails: { arrayValue: { values: memberEmails.map((stringValue) => ({ stringValue })) } },
    createdBy: { stringValue: memberEmails[0] },
  };
  const res = await fetch(`${FS}/trips?documentId=${id}`, { method: "POST", headers: OWNER, body: JSON.stringify({ fields }) });
  expect(res.ok).toBe(true);
}

export async function signIn(page: Page, email: string) {
  const popupPromise = page.waitForEvent("popup");
  await page.getByRole("button", { name: /google/i }).click();
  const popup = await popupPromise;
  // Emulator widget binds its click handlers after load; retry until the form opens.
  await expect(async () => {
    await popup.locator("#add-account-button").click();
    await expect(popup.locator("#email-input")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await popup.locator("#email-input").fill(email);
  await popup.locator("#sign-in").click();
}
