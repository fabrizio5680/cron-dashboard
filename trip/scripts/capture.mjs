#!/usr/bin/env node
// Screenshots of the Trip view on a real Google basemap, for a design review. Run through npm, which builds with the
// emulators and real Google first and starts them:
//   npm run capture --prefix trip
// Seeds a sample Amsterdam Trip into the emulator, signs in, and saves desktop, phone-peek, phone-half and
// phone-interest PNGs to trip/captures/ (gitignored). Costs a little Maps quota: map loads and Route Matrix calls.
// The preview server runs in this process on its own port, so it can't outlive the run or collide with e2e (4174).
import { mkdirSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { preview } from "vite";
import { DATABASE } from "./seed-amsterdam.mjs";

const TRIP = fileURLToPath(new URL("..", import.meta.url));
const PORT = 4175;
const ANA = "ana@example.com";

// The newest file under dir, so a build older than the source it claims to show is refused.
const newest = (dir) =>
  Math.max(...readdirSync(dir, { recursive: true }).map((f) => statSync(join(dir, f))).filter((s) => s.isFile()).map((s) => s.mtimeMs));

// Three Interests (two with Pictograms, one with initials), 13 rated Places and 4 Stays: every pin form shows.
async function seed() {
  const db = getFirestore(initializeApp({ projectId: process.env.GCLOUD_PROJECT ?? "cron-dashboard-fb5680" }), DATABASE);
  const trip = db.collection("trips").doc("ams");
  const added = { addedBy: ANA, addedAt: Timestamp.now() };
  await trip.set({ name: "Amsterdam", startDate: "2027-05-12", endDate: "2027-05-16", timeZone: "Europe/Amsterdam", memberEmails: [ANA, "marco@example.com"], createdBy: ANA, createdAt: Timestamp.now(), mapCenter: { lat: 52.369, lng: 4.892 }, mapZoom: 14 });
  await trip.collection("interests").doc("coffee").set({ name: "Coffeeshop", color: "green", pictogram: "cup", ...added });
  await trip.collection("interests").doc("bar").set({ name: "Smoker-friendly bar", color: "violet", pictogram: "glass", ...added });
  await trip.collection("interests").doc("food").set({ name: "Late food", color: "orange", ...added });
  const places = [["The Rookies", "coffee", 52.3633, 4.8827, 4.6], ["Original Dampkring", "coffee", 52.3683, 4.8905, 4.4], ["Siberië", "coffee", 52.3794, 4.8875, 4.7], ["Abraxas", "coffee", 52.3727, 4.8921, 4.6], ["Family First", "coffee", 52.3668, 4.8975, 4.5], ["Barney's Uptown", "bar", 52.3818, 4.886, 4.6], ["Kashmir Lounge", "bar", 52.3627, 4.859, 4.4], ["Café Hill Street Blues", "bar", 52.3747, 4.8985, 4.6], ["Jolly Joker", "coffee", 52.3726, 4.9002, 4.4], ["Grey Area", "coffee", 52.3745, 4.8838, 4.6], ["Boerejongens Centrum", "coffee", 52.3637, 4.8979, 4.5], ["Het Ballonnetje", "coffee", 52.3633, 4.9115, 4.6], ["Febo Leidsestraat", "food", 52.3655, 4.8838, 4.0]];
  for (const [i, [name, interestId, lat, lng, score]] of places.entries())
    await trip.collection("places").doc(`p${i}`).set({ name, note: "", interestId, position: { lat, lng }, positionSource: "member", rating: { score, count: 1000, source: "Google via Wanderlog", takenOn: "2026-11" }, ...added });
  const stays = [["Canal loft, Jordaan", 52.376, 4.881], ["Hotel by Leidseplein", 52.3637, 4.881], ["Studio in De Pijp", 52.354, 4.893], ["Apartment in Oost", 52.361, 4.926]];
  for (const [i, [name, lat, lng]] of stays.entries())
    await trip.collection("stays").doc(`s${i}`).set({ name, note: "", position: { lat, lng }, positionSource: "member", checkIn: "2027-05-12", checkOut: "2027-05-16", guests: 4, ...added });
}

async function signedIn(browser, options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/trips/ams`);
  const popup = page.waitForEvent("popup");
  await page.getByRole("button", { name: /google/i }).click();
  const widget = await popup;
  // The emulator's sign-in widget binds its handlers after load; retry until the form opens.
  for (let n = 0; n < 20; n++) {
    try {
      await widget.locator("#add-account-button").click({ timeout: 1000 });
      await widget.locator("#email-input").waitFor({ timeout: 1000 });
      break;
    } catch {}
  }
  await widget.locator("#email-input").fill(ANA);
  await widget.locator("#sign-in").click();
  await page.getByRole("heading", { name: "Amsterdam" }).waitFor();
  // Tiles, markers and Route Matrix minutes arrive after the heading.
  await page.waitForTimeout(6000);
  return { page, close: () => context.close() };
}

async function main() {
  const out = join(TRIP, "captures");
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("no emulator: run `npm run capture --prefix trip`, which starts one");
  if (statSync(join(TRIP, "dist/index.html")).mtimeMs < newest(join(TRIP, "src")))
    throw new Error("dist/ is older than src/: run `npm run capture --prefix trip`, which rebuilds first");
  mkdirSync(out, { recursive: true });
  await seed();
  const server = await preview({ root: TRIP, logLevel: "warn", preview: { host: "127.0.0.1", port: PORT, strictPort: true } });
  const browser = await chromium.launch();
  try {
    const desktop = await signedIn(browser, { viewport: { width: 1440, height: 900 } });
    await desktop.page.screenshot({ path: join(out, "desktop.png") });
    await desktop.close();

    const phone = await signedIn(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await phone.page.screenshot({ path: join(out, "phone-peek.png") });
    await phone.page.locator(".peek-summary").click();
    await phone.page.waitForTimeout(800);
    await phone.page.screenshot({ path: join(out, "phone-half.png") });
    await phone.page.getByRole("button", { name: "Trip menu" }).click();
    await phone.page.getByRole("button", { name: "Interests" }).click();
    await phone.page.getByRole("button", { name: "Coffeeshop" }).click();
    await phone.page.waitForTimeout(800);
    await phone.page.screenshot({ path: join(out, "phone-interest.png"), fullPage: true });
    await phone.close();
  } finally {
    await browser.close();
    await server.close();
  }
  console.log(`Saved desktop, phone-peek, phone-half and phone-interest PNGs to ${out} (${new Date().toISOString()}).`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
