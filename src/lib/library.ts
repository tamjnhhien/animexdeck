import { z } from "zod";
import { db } from "./db";
import { kindOf } from "./media";
import { advance, canAdvance, withStatus } from "./progress";
import { itemSchema, type ImportPayload } from "./schemas";
import { itemKey } from "./transfer";

/** Writes to the library. Server actions and the REST API both go through here. */

export const idSchema = z.string().min(1).max(64);

/** Creates the work, or updates it when an id is given. Leaves its collections alone unless they are passed. */
export async function writeItem(itemId: string | null, input: unknown, collectionIds?: string[]) {
  const parsed = itemSchema.parse(input);
  const links = collectionIds && z.array(idSchema).max(500).parse(collectionIds);
  const data = { ...parsed, ...withStatus(parsed, parsed.status), kind: kindOf(parsed.format) };

  return db.$transaction(async (tx) => {
    if (!itemId) {
      const item = await tx.mediaItem.create({
        data: { ...data, collections: { create: (links ?? []).map((collectionId) => ({ collectionId })) } },
      });
      await tx.activityLog.create({ data: { itemId: item.id, type: "ADDED" } });
      return item.id;
    }

    const before = await tx.mediaItem.findUniqueOrThrow({ where: { id: itemId } });
    await tx.mediaItem.update({ where: { id: itemId }, data });

    if (links) {
      const current = await tx.collectionItem.findMany({ where: { itemId } });
      const linked = new Set(current.map((link) => link.collectionId));
      await tx.collectionItem.deleteMany({ where: { itemId, collectionId: { notIn: links } } });
      await tx.collectionItem.createMany({
        data: links.filter((c) => !linked.has(c)).map((collectionId) => ({ collectionId, itemId })),
      });
    }

    if (before.progress !== data.progress) {
      await tx.activityLog.create({
        data: { itemId, type: "PROGRESS", value: data.progress, status: data.status },
      });
    } else if (before.status !== data.status) {
      await tx.activityLog.create({ data: { itemId, type: "STATUS", status: data.status } });
    }
    if (data.rating !== null && before.rating !== data.rating) {
      await tx.activityLog.create({ data: { itemId, type: "RATED", value: data.rating } });
    }
    return itemId;
  });
}

/** +1 episode or chapter. Retries when another tab changed the same work in between. */
export async function advanceProgress(itemId: string) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const item = await db.mediaItem.findUniqueOrThrow({ where: { id: itemId } });
    if (!canAdvance(item)) return item;
    const next = advance(item);
    const { count } = await db.mediaItem.updateMany({
      where: { id: itemId, progress: item.progress },
      data: next,
    });
    if (count) {
      await db.activityLog.create({
        data: { itemId, type: "PROGRESS", value: next.progress, status: next.status },
      });
      return { ...item, ...next };
    }
  }
  throw new Error("Progress kept changing while it was being updated");
}

/** Writes an import in one transaction: either every row is saved or none is. */
export async function writeImport({ rows, collections, onDuplicate }: ImportPayload) {
  return db.$transaction(
    async (tx) => {
      const select = { id: true, title: true, format: true } as const;
      const existing = new Map((await tx.mediaItem.findMany({ select })).map((item) => [itemKey(item), item.id]));

      const created = rows.filter((row) => !existing.has(itemKey(row.item)));
      const duplicates = rows.filter((row) => existing.has(itemKey(row.item)));
      const updated = onDuplicate === "update" ? duplicates : [];
      const complete = (item: (typeof rows)[number]["item"]) => ({
        ...item,
        ...withStatus(item, item.status),
        kind: kindOf(item.format),
      });

      await tx.mediaItem.createMany({ data: created.map((row) => complete(row.item)) });
      for (const row of updated) {
        await tx.mediaItem.update({ where: { id: existing.get(itemKey(row.item)) }, data: complete(row.item) });
      }

      const ids = new Map((await tx.mediaItem.findMany({ select })).map((item) => [itemKey(item), item.id]));
      await tx.activityLog.createMany({
        data: created.map((row) => ({ itemId: ids.get(itemKey(row.item))!, type: "ADDED" as const })),
      });

      const written = [...created, ...updated];
      const descriptions = new Map(collections.map((c) => [c.name, c.description]));
      const names = new Set([...descriptions.keys(), ...written.flatMap((row) => row.collections)]);
      const known = await tx.collection.findMany({ select: { id: true, name: true } });
      const collectionIds = new Map(known.map((c) => [c.name, c.id]));
      for (const name of names) {
        if (collectionIds.has(name)) continue;
        const saved = await tx.collection.create({ data: { name, description: descriptions.get(name) ?? null } });
        collectionIds.set(name, saved.id);
      }

      const links = await tx.collectionItem.findMany({ select: { collectionId: true, itemId: true } });
      const linked = new Set(links.map((link) => `${link.collectionId}:${link.itemId}`));
      await tx.collectionItem.createMany({
        data: written.flatMap((row) =>
          [...new Set(row.collections)]
            .map((name) => ({ collectionId: collectionIds.get(name)!, itemId: ids.get(itemKey(row.item))! }))
            .filter((link) => !linked.has(`${link.collectionId}:${link.itemId}`)),
        ),
      });

      return { created: created.length, updated: updated.length, skipped: duplicates.length - updated.length };
    },
    { timeout: 60_000 },
  );
}
