import { describe, expect, it } from "vitest";
import { itemSchema } from "@/lib/schemas";

const valid = { title: "Akira", format: "MANGA", status: "PLANNED", progress: 0 };
const messages = (over: object) => itemSchema.safeParse({ ...valid, ...over }).error?.issues.map((issue) => issue.message);

describe("itemSchema", () => {
  it("fills in what is left out", () => {
    expect(itemSchema.parse({ ...valid, title: "  Akira  ", creator: " " })).toMatchObject({
      title: "Akira", total: null, rating: null, creator: null, genres: [], tags: [], coverUrl: null,
    });
  });

  it("drops repeated labels", () => {
    expect(itemSchema.parse({ ...valid, tags: ["xem lại", " xem lại ", "bản in"] }).tags).toEqual(["xem lại", "bản in"]);
  });

  it.each([
    ["an empty title", { title: " " }],
    ["negative progress", { progress: -1 }],
    ["fractional progress", { progress: 1.5 }],
    ["progress past the total", { progress: 13, total: 12 }],
    ["a zero total", { total: 0 }],
    ["a rating above 10", { rating: 11 }],
    ["an unknown status", { status: "WATCHING" }],
    ["an unknown format", { format: "PODCAST" }],
    ["too many tags", { tags: Array.from({ length: 13 }, (_, i) => `t${i}`) }],
    ["a script as cover", { coverUrl: "javascript:alert(1)" }],
    ["a plain http cover", { coverUrl: "http://example.com/a.jpg" }],
  ])("rejects %s", (_, over) => {
    expect(messages(over)).toHaveLength(1);
  });
});
