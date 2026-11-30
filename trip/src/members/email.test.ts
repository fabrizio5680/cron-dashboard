import { expect, test } from "vitest";
import { normaliseEmail } from "./email";

test("trims and lowercases", () => {
  expect(normaliseEmail("  Ana.K@Example.COM \n")).toBe("ana.k@example.com");
});

test("keeps plus tags and subdomains", () => {
  expect(normaliseEmail("marco+trips@mail.example.co.uk")).toBe("marco+trips@mail.example.co.uk");
});

test.each(["", "   ", "ana", "ana@", "@example.com", "ana@example", "ana@@example.com", "ana @example.com", "ana@example.com.", "ana@.example.com"])(
  "rejects a bad shape: %j",
  (raw) => {
    expect(normaliseEmail(raw)).toBeNull();
  },
);
