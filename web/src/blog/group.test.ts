import { describe, expect, it } from "vitest";
import { groupByCategory } from "./group";

describe("groupByCategory", () => {
  it("groups posts by category, newest first within each, categories by latest post", () => {
    const posts = [
      { category: "a", timestamp: "2026-11-01T00:00:00Z", title: "a1" },
      { category: "b", timestamp: "2026-11-03T00:00:00Z", title: "b1" },
      { category: "a", timestamp: "2026-11-02T00:00:00Z", title: "a2" },
    ];
    expect(groupByCategory(posts)).toEqual([
      ["b", [posts[1]]],
      ["a", [posts[2], posts[0]]],
    ]);
  });
});
