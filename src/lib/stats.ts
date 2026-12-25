import type { Item, Status } from "./media";
import { STATUSES } from "./media";

/** Labels with how often they are used, most used first. */
function countLabels(labels: string[]) {
  const counts = new Map<string, number>();
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function libraryStats(items: Item[]) {
  const rated = items.flatMap((item) => item.rating ?? []);

  const byStatus = Object.fromEntries(STATUSES.map((status) => [status, 0])) as Record<Status, number>;
  for (const item of items) byStatus[item.status] += 1;

  const sum = (kind: Item["kind"]) =>
    items.reduce((total, item) => (item.kind === kind ? total + item.progress : total), 0);

  return {
    episodes: sum("ANIMATION"),
    chapters: sum("COMIC"),
    byStatus,
    ratedCount: rated.length,
    averageRating: rated.length ? rated.reduce((a, b) => a + b, 0) / rated.length : null,
    ratings: Array.from({ length: 10 }, (_, i) => ({ score: i + 1, count: rated.filter((r) => r === i + 1).length })),
    genres: countLabels(items.flatMap((item) => item.genres)),
    tags: countLabels(items.flatMap((item) => item.tags)),
  };
}
