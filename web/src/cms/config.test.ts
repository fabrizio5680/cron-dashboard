import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { postsCollection } from "./config";
import { EMULATOR_PORTS } from "./emulators";
import { OWNER_EMAIL, STATUSES, isOwner } from "../firebase";

const repoFile = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), "utf8");

describe("owner gate", () => {
  test("allows the verified owner", () => {
    expect(isOwner({ email: OWNER_EMAIL, emailVerified: true })).toBe(true);
  });
  test("denies signed-out, other users, and unverified owner", () => {
    expect(isOwner(null)).toBe(false);
    expect(isOwner({ email: "eve@example.com", emailVerified: true })).toBe(false);
    expect(isOwner({ email: OWNER_EMAIL, emailVerified: false })).toBe(false);
  });
  test("firestore.rules and storage.rules gate on the same owner email", () => {
    for (const rules of ["firebase/firestore.rules", "firebase/storage.rules"])
      expect([...repoFile(rules).matchAll(/token\.email == '([^']+)'/g)].map((m) => m[1])).toEqual([OWNER_EMAIL]);
  });
});

test("emulator ports match firebase.json", () => {
  const { emulators } = JSON.parse(repoFile("firebase.json"));
  expect(EMULATOR_PORTS).toEqual({ auth: emulators.auth.port, firestore: emulators.firestore.port });
});

describe("posts dashboard collection", () => {
  test("lists posts across all categories, newest first", () => {
    expect(postsCollection.path).toBe("posts");
    expect(postsCollection.collectionGroup).toBe(true);
    expect(postsCollection.initialSort).toEqual(["timestamp", "desc"]);
  });
  test("only title is editable", () => {
    const p = postsCollection.properties as Record<string, { readOnly?: boolean }>;
    for (const k of ["category", "timestamp", "status", "output", "duration", "logUrl"]) expect(p[k].readOnly).toBe(true);
    expect(p.title.readOnly).toBeFalsy();
  });
  test("status choices are the shared status list", () => {
    const status = postsCollection.properties.status as { enumValues: Record<string, string> };
    expect(Object.keys(status.enumValues)).toEqual([...STATUSES]);
  });
});
