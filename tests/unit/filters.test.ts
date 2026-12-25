import { describe, expect, it } from "vitest";
import { filterItems, parseFilters } from "@/lib/filters";
import type { Item } from "@/lib/media";

const base: Item = {
  id: "", title: "", originalTitle: null, kind: "ANIMATION", format: "ANIME", status: "PLANNED", progress: 0, total: null, rating: null,
  creator: null, year: null, genres: [], tags: [], note: null, coverUrl: null, updatedAt: "2026-01-01T00:00:00.000Z", collectionIds: [],
};
const items: Item[] = [
  { ...base, id: "a", title: "Thần Đồng Đất Việt", kind: "COMIC", format: "COMIC", tags: ["truyện Việt"], rating: 8, updatedAt: "2026-01-03T00:00:00.000Z" },
  { ...base, id: "b", title: "Akira", originalTitle: "アキラ", kind: "COMIC", format: "MANGA", status: "COMPLETED", genres: ["Sci-fi"], rating: 10 },
  { ...base, id: "c", title: "Arcane", format: "CARTOON", status: "IN_PROGRESS", genres: ["Sci-fi", "Drama"], updatedAt: "2026-01-02T00:00:00.000Z" },
];
const run = (query: string) => {
  const filters = parseFilters(new URLSearchParams(query));
  if (!filters.success) throw filters.error;
  return filterItems(items, filters.data).map((item) => item.id).join("");
};

describe("filterItems", () => {
  it.each([
    ["", "acb"],
    ["status=COMPLETED&status=IN_PROGRESS", "cb"],
    ["kind=COMIC", "ab"],
    ["format=MANGA&format=CARTOON", "cb"],
    ["genre=Sci-fi&minRating=9", "b"],
    ["tag=truyện Việt", "a"],
    ["q=than dong viet", "a"],
    ["q=アキラ", "b"],
    ["q=zzz", ""],
    ["sort=title", "bca"],
    ["sort=rating", "bac"],
  ])("%s", (query, expected) => expect(run(query)).toBe(expected));

  it.each(["status=NOPE", "kind=FILM", "minRating=abc", "minRating=11", "sort=random"])("refuses %s", (query) => {
    expect(parseFilters(new URLSearchParams(query)).success).toBe(false);
  });
});
