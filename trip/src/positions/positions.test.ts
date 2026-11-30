import { expect, test } from "vitest";
import { pinId, pinRef } from "./positions";

test("a pin id decodes back to the item it was made from", () => {
  expect(pinId({ kind: "stays", id: "s1" })).toBe("stays/s1");
  expect(pinRef(pinId({ kind: "places", id: "p1" }))).toEqual({ kind: "places", id: "p1" });
  expect(pinRef(pinId({ kind: "stays", id: "s1" }))).toEqual({ kind: "stays", id: "s1" });
});
