"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { advanceProgress, idSchema as id, writeImport, writeItem } from "./library";
import { STATUSES } from "./media";
import { withStatus } from "./progress";
import { collectionSchema, importPayloadSchema, type ImportPayload } from "./schemas";
import { seedLibrary } from "./seed";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; fields?: Record<string, string> };

/** Runs a mutation, refreshes every page and turns known failures into messages. */
async function run<T>(work: () => Promise<T>, duplicateMessage = "Mục này đã tồn tại."): Promise<ActionResult<T>> {
  try {
    const data = await work();
    revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const fields: Record<string, string> = {};
      for (const issue of error.issues) fields[String(issue.path[0])] ??= issue.message;
      return { ok: false, error: error.issues[0]?.message ?? "Dữ liệu không hợp lệ.", fields };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return { ok: false, error: duplicateMessage };
      if (error.code === "P2025" || error.code === "P2003") {
        return { ok: false, error: "Mục này không còn tồn tại. Tải lại trang để xem dữ liệu mới nhất." };
      }
    }
    console.error(error);
    return { ok: false, error: "Chưa lưu được thay đổi. Kiểm tra kết nối rồi thử lại." };
  }
}

const DUPLICATE_ITEM = "Thư viện đã có tác phẩm cùng tên và cùng loại.";

export async function saveItem(itemId: string | null, input: unknown, collectionIds: string[]) {
  return run(() => writeItem(itemId && id.parse(itemId), input, collectionIds), DUPLICATE_ITEM);
}

export async function deleteItem(itemId: string) {
  return run(async () => {
    await db.mediaItem.delete({ where: { id: id.parse(itemId) } });
  });
}

export async function advanceItem(itemId: string) {
  return run(async () => {
    await advanceProgress(id.parse(itemId));
  });
}

const progressSchema = z.object({ progress: z.number().int().min(0).max(100_000), status: z.enum(STATUSES) });

/** Undo for +1: restores the earlier state and drops the log entry it made. */
export async function restoreProgress(itemId: string, previous: unknown) {
  return run(async () => {
    const data = progressSchema.parse(previous);
    await db.$transaction(async (tx) => {
      await tx.mediaItem.update({ where: { id: id.parse(itemId) }, data });
      const last = await tx.activityLog.findFirst({
        where: { itemId, type: "PROGRESS", value: data.progress + 1 },
        orderBy: { createdAt: "desc" },
      });
      if (last) await tx.activityLog.delete({ where: { id: last.id } });
    });
  });
}

export async function setItemStatus(itemId: string, status: unknown) {
  return run(async () => {
    const next = z.enum(STATUSES).parse(status);
    await db.$transaction(async (tx) => {
      const item = await tx.mediaItem.findUniqueOrThrow({ where: { id: id.parse(itemId) } });
      if (item.status === next) return;
      await tx.mediaItem.update({ where: { id: itemId }, data: withStatus(item, next) });
      await tx.activityLog.create({ data: { itemId, type: "STATUS", status: next } });
    });
  });
}

const DUPLICATE_COLLECTION = "Đã có bộ sưu tập trùng tên.";

export async function saveCollection(collectionId: string | null, input: unknown) {
  return run(async () => {
    const data = collectionSchema.parse(input);
    const saved = collectionId
      ? await db.collection.update({ where: { id: id.parse(collectionId) }, data })
      : await db.collection.create({ data });
    return saved.id;
  }, DUPLICATE_COLLECTION);
}

export async function deleteCollection(collectionId: string) {
  return run(async () => {
    await db.collection.delete({ where: { id: id.parse(collectionId) } });
  });
}

export async function setCollectionItems(collectionId: string, itemIds: string[]) {
  return run(async () => {
    id.parse(collectionId);
    const wanted = z.array(id).max(5000).parse(itemIds);
    await db.$transaction(async (tx) => {
      const current = await tx.collectionItem.findMany({ where: { collectionId } });
      const have = new Set(current.map((link) => link.itemId));
      await tx.collectionItem.deleteMany({ where: { collectionId, itemId: { notIn: wanted } } });
      await tx.collectionItem.createMany({
        data: wanted.filter((itemId) => !have.has(itemId)).map((itemId) => ({ collectionId, itemId })),
      });
    });
  });
}

export async function loadSampleLibrary() {
  return run(() => seedLibrary(db));
}

/** Saves a previewed import. Everything is validated again before it is written. */
export async function importLibrary(input: ImportPayload) {
  return run(() => writeImport(importPayloadSchema.parse(input)));
}
