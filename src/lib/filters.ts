import { z } from "zod";
import { FORMAT_LABEL, FORMATS, KINDS, STATUSES, type Item } from "./media";
import { fold } from "./utils";

/** Library filters. The page, the REST API and filtered exports all read them from the same query string. */

export const SORTS = ["updated", "title", "rating", "year"] as const;
export type Sort = (typeof SORTS)[number];

const COMPARE: Record<Sort, (a: Item, b: Item) => number> = {
  updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
  title: (a, b) => a.title.localeCompare(b.title, "vi"),
  rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0),
  year: (a, b) => (b.year ?? 0) - (a.year ?? 0),
};

const text = z.string().trim().max(200).default("");

const filterSchema = z.object({
  q: text,
  status: z.array(z.enum(STATUSES)),
  kind: z.enum(KINDS).optional(),
  format: z.array(z.enum(FORMATS)),
  genre: text,
  tag: text,
  minRating: z.coerce.number().int().min(1).max(10).optional(),
  sort: z.enum(SORTS).default("updated"),
});
export type Filters = z.output<typeof filterSchema>;

/** Repeat `status` and `format` to match any of several values. */
export function parseFilters(params: URLSearchParams) {
  const one = (name: string) => params.get(name) || undefined;
  return filterSchema.safeParse({
    q: one("q"),
    status: params.getAll("status"),
    kind: one("kind"),
    format: params.getAll("format"),
    genre: one("genre"),
    tag: one("tag"),
    minRating: one("minRating"),
    sort: one("sort"),
  });
}

export const NO_FILTERS: Filters = { q: "", status: [], format: [], genre: "", tag: "", sort: "updated" };

/** Every facet has to match; search ignores case and accents and needs every word. */
export function filterItems(items: Item[], filters: Filters) {
  const words = fold(filters.q).split(/\s+/).filter(Boolean);
  return items
    .filter((item) => {
      if (filters.status.length && !filters.status.includes(item.status)) return false;
      if (filters.kind && item.kind !== filters.kind) return false;
      if (filters.format.length && !filters.format.includes(item.format)) return false;
      if (filters.genre && !item.genres.includes(filters.genre)) return false;
      if (filters.tag && !item.tags.includes(filters.tag)) return false;
      if (filters.minRating && (item.rating ?? 0) < filters.minRating) return false;
      if (!words.length) return true;
      const haystack = fold([item.title, item.originalTitle, item.creator, FORMAT_LABEL[item.format], ...item.genres, ...item.tags].join(" "));
      return words.every((word) => haystack.includes(word));
    })
    .sort(COMPARE[filters.sort]);
}
