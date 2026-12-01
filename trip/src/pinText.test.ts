import { expect, test } from "vitest";
import { NAME_ZOOM, pinText } from "./pinText";

test("zoomed in, a Place pin reads its name then its minutes", () => {
  expect(pinText({ caption: "Grey Area", label: "7′" }, NAME_ZOOM)).toBe("Grey Area · 7′");
  expect(pinText({ caption: "Grey Area" }, NAME_ZOOM + 2)).toBe("Grey Area");
});

test("zoomed out, or before the map reports a zoom, the name gives way and only the minutes stay", () => {
  expect(pinText({ caption: "Grey Area", label: "7′" }, NAME_ZOOM - 1)).toBe("7′");
  expect(pinText({ caption: "Grey Area" }, undefined)).toBe("");
});

test("a pin without a caption (a Stay) never shows text of its own", () => {
  expect(pinText({}, NAME_ZOOM)).toBe("");
});
