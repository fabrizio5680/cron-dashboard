import { expect, test } from "vitest";
import { installPath, isIosSafari } from "./install";

const none = { install: false, deferred: false, iosSafari: false, standalone: false };

test("Install app uses navigator.install() first, then the saved prompt, then the iOS hint", () => {
  expect(installPath({ ...none, install: true, deferred: true, iosSafari: true })).toBe("install");
  expect(installPath({ ...none, deferred: true, iosSafari: true })).toBe("prompt");
  expect(installPath({ ...none, iosSafari: true })).toBe("ios");
});

test("Install app is hidden in the installed app, and where no way to install applies", () => {
  expect(installPath({ install: true, deferred: true, iosSafari: true, standalone: true })).toBeNull();
  expect(installPath(none)).toBeNull();
});

test("iOS Safari is told apart from desktop Safari and other iOS browsers", () => {
  const iphone =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
  const chromeIos =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1";
  expect(isIosSafari(iphone, 5)).toBe(true);
  // iPadOS Safari reports a Mac; only touch gives it away.
  expect(isIosSafari(mac, 5)).toBe(true);
  expect(isIosSafari(mac, 0)).toBe(false);
  expect(isIosSafari(chromeIos, 5)).toBe(false);
});
