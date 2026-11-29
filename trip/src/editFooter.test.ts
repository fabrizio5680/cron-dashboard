import { expect, test } from "vitest";
import { editFooter } from "./editFooter";

const NOW = new Date("2027-05-03T12:00:00Z");
const MEMBERS = ["ana@example.com", "marco@example.com"];
const ago = (seconds: number) => new Date(NOW.getTime() - seconds * 1000);

test("added only: just who added it, as the email prefix", () => {
  expect(editFooter({ addedBy: "ana@example.com", memberEmails: MEMBERS, now: NOW })).toBe("Added by ana");
});

test("added and edited: who edited it and when", () => {
  expect(
    editFooter({ addedBy: "ana@example.com", editedBy: "marco@example.com", editedAt: ago(2 * 86400 + 60), memberEmails: MEMBERS, now: NOW }),
  ).toBe("Added by ana · edited by marco, 2 days ago");
});

test("someone no longer a Member is marked (left)", () => {
  expect(
    editFooter({ addedBy: "eve.k@example.org", editedBy: "marco@example.com", editedAt: ago(3600), memberEmails: ["ana@example.com"], now: NOW }),
  ).toBe("Added by eve.k (left) · edited by marco (left), 1 hour ago");
});

test.each([
  [10, "just now"],
  [5 * 60, "5 minutes ago"],
  [3 * 3600, "3 hours ago"],
  [86400, "1 day ago"],
  [45 * 86400, "1 month ago"],
  [400 * 86400, "1 year ago"],
])("edited %i seconds ago reads %j", (seconds, when) => {
  expect(editFooter({ addedBy: "ana@example.com", editedBy: "ana@example.com", editedAt: ago(seconds), memberEmails: MEMBERS, now: NOW })).toBe(
    `Added by ana · edited by ana, ${when}`,
  );
});
