import { expect, test } from "vitest";
import { signInMethod } from "./signIn";

test("the installed app signs in by redirect; a browser tab keeps the popup", () => {
  expect(signInMethod(true)).toBe("redirect");
  expect(signInMethod(false)).toBe("popup");
});
