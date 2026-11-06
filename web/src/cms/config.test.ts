import { describe, expect, test } from "vitest";
import { isOwner, postsCollection } from "./config";

describe("owner gate", () => {
  test("allows the verified owner", () => {
    expect(isOwner({ email: "fabrizio5680@gmail.com", emailVerified: true })).toBe(true);
  });
  test("denies signed-out, other users, and unverified owner", () => {
    expect(isOwner(null)).toBe(false);
    expect(isOwner({ email: "eve@example.com", emailVerified: true })).toBe(false);
    expect(isOwner({ email: "fabrizio5680@gmail.com", emailVerified: false })).toBe(false);
  });
});

describe("posts dashboard collection", () => {
  test("lists posts across all categories, newest first", () => {
    expect(postsCollection.path).toBe("posts");
    expect(postsCollection.collectionGroup).toBe(true);
    expect(postsCollection.initialSort).toEqual(["timestamp", "desc"]);
  });
  test("agent-generated fields are read-only; title and category editable", () => {
    const p = postsCollection.properties as Record<string, { readOnly?: boolean }>;
    for (const k of ["timestamp", "status", "output", "duration"]) expect(p[k].readOnly).toBe(true);
    for (const k of ["title", "category"]) expect(p[k].readOnly).toBeFalsy();
  });
});
