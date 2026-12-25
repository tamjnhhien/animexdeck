import { db } from "./db";
import { NotFoundError } from "./errors";
import type { Activity, CollectionSummary, Item } from "./media";

const asItem = {
  omit: { createdAt: true },
  include: { collections: { select: { collectionId: true } } },
} as const;

type Row = Omit<Item, "updatedAt" | "collectionIds"> & { updatedAt: Date; collections: { collectionId: string }[] };

function toItem({ collections, updatedAt, ...item }: Row): Item {
  return { ...item, updatedAt: updatedAt.toISOString(), collectionIds: collections.map((c) => c.collectionId) };
}

export async function getItems(): Promise<Item[]> {
  return (await db.mediaItem.findMany({ orderBy: { updatedAt: "desc" }, ...asItem })).map(toItem);
}

export async function getItem(id: string): Promise<Item> {
  const item = await db.mediaItem.findUnique({ where: { id }, ...asItem });
  if (!item) throw new NotFoundError();
  return toItem(item);
}

export function getCollections(): Promise<CollectionSummary[]> {
  return db.collection.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, description: true },
  });
}

export async function getRecentActivity(take = 12): Promise<Activity[]> {
  const rows = await db.activityLog.findMany({ orderBy: { createdAt: "desc" }, take });
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
}
