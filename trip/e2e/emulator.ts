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

// Plain JS values to and from Firestore REST values (strings, numbers, booleans, Dates, arrays, maps).
type Value = Record<string, any>;
const toValue = (v: unknown): Value =>
  typeof v === "string" ? { stringValue: v }
  : v instanceof Date ? { timestampValue: v.toISOString() }
  : typeof v === "boolean" ? { booleanValue: v }
  : typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : Array.isArray(v) ? { arrayValue: { values: v.map(toValue) } }
  : { mapValue: { fields: toFields(v as object) } };
const toFields = (o: object) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, toValue(v)]));
const fromValue = (v: Value): unknown =>
  "mapValue" in v ? fromFields(v.mapValue.fields ?? {})
  : "arrayValue" in v ? (v.arrayValue.values ?? []).map(fromValue)
  : "integerValue" in v ? Number(v.integerValue)
  : Object.values(v)[0];
const fromFields = (f: Record<string, Value>) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, fromValue(v)]));

// Writes a document as the owner (rules bypassed). `path` is e.g. "trips/t1/places/p1".
export async function seedDoc(path: string, data: object) {
  const res = await fetch(`${FS}/${path}`, { method: "PATCH", headers: OWNER, body: JSON.stringify({ fields: toFields(data) }) });
  expect(res.ok, await res.clone().text()).toBe(true);
}

// A Member's edit of `fields` on a document, through the rules: signed with an unsigned emulator token for `email`, and
// stamped editedBy/editedAt as the app does. Returns the HTTP status (200 allowed, 403 denied).
export async function memberEdit(path: string, email: string, fields: object) {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const token = `${b64({ alg: "none", typ: "JWT" })}.${b64({
    iss: `https://securetoken.google.com/${PROJECT}`, aud: PROJECT, sub: email, user_id: email, email, email_verified: true,
    iat: now, exp: now + 3600, auth_time: now, firebase: { sign_in_provider: "google.com", identities: {} },
  })}.`;
  const update = { name: `${DB}/documents/${path}`, fields: toFields({ ...fields, editedBy: email }) };
  const write = { update, updateMask: { fieldPaths: [...Object.keys(fields), "editedBy"] }, updateTransforms: [{ fieldPath: "editedAt", setToServerValue: "REQUEST_TIME" }] };
  const res = await fetch(`${HOST}/v1/${DB}/documents:commit`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ writes: [write] }),
  });
  return res.status;
}

// Reads a document back as the owner; null when it does not exist. Timestamps come back as ISO strings.
export async function readDoc(path: string): Promise<Record<string, any> | null> {
  const res = await fetch(`${FS}/${path}`, { headers: OWNER });
  if (res.status === 404) return null;
  expect(res.ok).toBe(true);
  return fromFields((await res.json()).fields ?? {});
}

// Every document of a collection as the owner, each with its `id`. `path` is e.g. "trips/t1/interests".
export async function readDocs(path: string): Promise<Record<string, any>[]> {
  const res = await fetch(`${FS}/${path}`, { headers: OWNER });
  expect(res.ok).toBe(true);
  return ((await res.json()).documents ?? []).map((d: { name: string; fields?: Record<string, Value> }) => ({
    id: d.name.split("/").pop(),
    ...fromFields(d.fields ?? {}),
  }));
}

// The Trip ids a query over `trips` returns, as the owner.
export async function tripIds(): Promise<string[]> {
  const res = await fetch(`${FS}/trips`, { headers: OWNER });
  return ((await res.json()).documents ?? []).map((d: { name: string }) => d.name.split("/").pop());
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

// From the next load on, the page runs as the installed app: display-mode: standalone matches. Playwright's
// emulateMedia has no display-mode.
export async function fakeStandalone(page: Page) {
  await page.addInitScript(() => {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (q: string) =>
      /display-mode:\s*standalone/.test(q) ? ({ ...real(q), matches: true, media: q } as MediaQueryList) : real(q);
  });
}
