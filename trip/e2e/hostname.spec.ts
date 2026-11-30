import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// The Maps key allows only web.app; on Firebase's other hostname Google refuses the map ("Sorry! Something went
// wrong"). index.html must move a visitor there to web.app, path and all, before the app loads.
test("a page opened on firebaseapp.com moves to the same path on web.app", async ({ page }) => {
  const index = readFileSync(new URL("../dist/index.html", import.meta.url), "utf8");
  await page.route("https://trip-map-fb5680.firebaseapp.com/**", (r) => r.fulfill({ contentType: "text/html", body: index }));
  await page.route("https://trip-map-fb5680.web.app/**", (r) => r.fulfill({ contentType: "text/html", body: "web.app" }));
  await page.goto("https://trip-map-fb5680.firebaseapp.com/trips/ams?x=1#h");
  await expect(page).toHaveURL("https://trip-map-fb5680.web.app/trips/ams?x=1#h");
});
