import { expect, test, type Page } from "@playwright/test";
import { E2E_FIXTURES } from "../src/google/e2e-fixtures";
import { seedDoc, signIn, wipe } from "./emulator";

// Needs the emulator build + Auth/Firestore emulators: run via `npm run test:e2e:emulators`.
test.skip(!process.env.FIRESTORE_EMULATOR_HOST, "requires Firebase emulators");

const ANA = "ana@example.com";
const [ROOKIES] = E2E_FIXTURES.places;
const SAVOY = E2E_FIXTURES.places.find((p) => p.id === "g-savoy")!;

// A Trip with one Interest, one Place and one Stay, ending on `endDate`.
async function seedTrip(id: string, name: string, endDate: string) {
  await seedDoc(`trips/${id}`, {
    name, startDate: "2020-01-01", endDate, timeZone: "Europe/Amsterdam",
    memberEmails: [ANA], createdBy: ANA, mapCenter: { lat: 52.37, lng: 4.89 }, mapZoom: 14,
  });
  await seedDoc(`trips/${id}/interests/coffee`, { name: "Coffeeshop", color: "#188038", addedBy: ANA });
  await seedDoc(`trips/${id}/places/p1`, {
    name: `Rookies ${id}`, note: "", interestId: "coffee", position: ROOKIES.location, positionSource: "member", addedBy: ANA,
  });
  await seedDoc(`trips/${id}/stays/s1`, {
    name: `Savoy ${id}`, precision: "exact", position: SAVOY.location, positionSource: "member", addedBy: ANA,
  });
}

test.beforeEach(async () => {
  await wipe();
  await seedTrip("ams", "Amsterdam", "2099-05-04");
  await seedTrip("rome", "Rome", "2099-06-04");
  await seedTrip("paris", "Paris", "2020-01-04");
});

const places = (page: Page) => page.getByRole("region", { name: "Places" });

// Which of a Trip's lists have a doc in Firestore's IndexedDB cache. Document keys hold the path segments, so the Trip
// id and the collection name show in a key's JSON. shortcut: reads Firestore's private store layout; if an SDK upgrade
// renames the store, this times out rather than passing.
const cachedKinds = (page: Page, tripId: string) =>
  page.evaluate(async (tripId) => {
    const keys: string[] = [];
    for (const { name } of await indexedDB.databases()) {
      if (!name?.startsWith("firestore/")) continue;
      const db = await new Promise<IDBDatabase>((ok, fail) => Object.assign(indexedDB.open(name), { onsuccess: (e: Event) => ok((e.target as IDBOpenDBRequest).result), onerror: fail }));
      for (const store of Array.from(db.objectStoreNames).filter((n) => n.startsWith("remoteDocuments"))) {
        const req = db.transaction(store).objectStore(store).getAllKeys();
        keys.push(...(await new Promise<IDBValidKey[]>((ok) => (req.onsuccess = () => ok(req.result)))).map((k) => JSON.stringify(k)));
      }
      db.close();
    }
    return ["interests", "places", "stays"].filter((kind) => keys.some((k) => k.includes(tripId) && k.includes(kind)));
  }, tripId);

test("an upcoming Trip never opened shows its lists offline after the Trips list loaded online; a past Trip shows none", async ({ page, context }) => {
  await page.goto("/");
  await signIn(page, ANA);
  await expect(page.getByRole("link", { name: "Paris" })).toBeVisible();
  expect(await page.evaluate(async () => !!(await navigator.serviceWorker.ready).active)).toBe(true);

  // The preload listeners have no visible sign: wait until Rome's lists are in the offline cache, then go offline.
  await expect.poll(() => cachedKinds(page, "rome"), { timeout: 20_000 }).toEqual(["interests", "places", "stays"]);
  await context.setOffline(true);
  await page.goto("/trips/rome");
  await expect(places(page).getByRole("button", { name: /Rookies rome/ })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: /^Offline$/ })).toBeVisible();
  await expect(page.getByRole("region", { name: "Compare Stays" })).toContainText("Savoy rome");
  await page.getByRole("button", { name: "Trip menu" }).click();
  await page.getByRole("button", { name: "Interests" }).click();
  await expect(page.getByRole("region", { name: "Interests" })).toContainText("Coffeeshop");

  // The past Trip's name and dates came with the Trips list, but none of its lists did.
  await page.goto("/trips/paris");
  await expect(page.getByRole("heading", { name: "Paris" })).toBeVisible();
  await expect(places(page)).toHaveCount(0);
  await expect(page.getByText("Savoy paris")).toHaveCount(0);
  await context.setOffline(false);
});
