import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { kindOf } from "./media";
import { readSample } from "./sample";
import { itemKey } from "./transfer";

const DAY = 86_400_000;

/** Adds the sample library. Works and collections that already exist are left untouched, so it can run again. */
export async function seedLibrary(db: PrismaClient) {
  const now = Date.now();
  const sample = readSample();

  return db.$transaction(
    async (tx) => {
      const select = { id: true, title: true, format: true } as const;
      const before = new Set((await tx.mediaItem.findMany({ select })).map(itemKey));
      const fresh = sample.items.filter(({ item }) => !before.has(itemKey(item)));

      await tx.mediaItem.createMany({
        data: fresh.map(({ item, daysSinceUpdate }, index) => ({
          ...item,
          kind: kindOf(item.format),
          createdAt: new Date(now - (daysSinceUpdate + 30) * DAY),
          updatedAt: new Date(now - daysSinceUpdate * DAY - index * 60_000),
        })),
        // The unique title and format also covers two seeds running at once.
        skipDuplicates: true,
      });
      const ids = new Map((await tx.mediaItem.findMany({ select })).map((item) => [itemKey(item), item.id]));

      await tx.activityLog.createMany({
        data: fresh.map(({ item, daysSinceUpdate }, index): Prisma.ActivityLogCreateManyInput => {
          const entry = {
            itemId: ids.get(itemKey(item))!,
            createdAt: new Date(now - daysSinceUpdate * DAY - (index + 1) * 11 * 60_000),
          };
          if (item.status === "PLANNED") return { ...entry, type: "ADDED" };
          if (item.status === "ON_HOLD") return { ...entry, type: "STATUS", status: item.status };
          return { ...entry, type: "PROGRESS", value: item.progress, status: item.status };
        }),
      });

      for (const collection of sample.collections) {
        if (await tx.collection.findUnique({ where: { name: collection.name } })) continue;
        const members = sample.items.filter((row) => row.collections.includes(collection.name));
        await tx.collection.create({
          data: { ...collection, items: { create: members.map(({ item }) => ({ itemId: ids.get(itemKey(item))! })) } },
        });
      }
      return fresh.length;
    },
    { timeout: 30_000 },
  );
}
