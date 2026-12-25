import { expect, it } from "vitest";
import * as actions from "@/lib/actions";
import { db } from "@/lib/db";
import * as queries from "@/lib/queries";
import { itemSchema } from "@/lib/schemas";

const input = {
  title: "Arcane", format: "CARTOON", status: "PLANNED", progress: 0, total: 3, rating: null,
  genres: ["Sci-fi"], tags: ["xem lại"], note: "**x**", coverUrl: "",
};
const find = async (title: string) => (await queries.getItems()).find((item) => item.title === title)!;

it("creates, validates and refuses duplicates", async () => {
  expect(await actions.saveItem(null, input, [])).toMatchObject({ ok: true });
  expect(await find("Arcane")).toMatchObject({ kind: "ANIMATION", genres: ["Sci-fi"], tags: ["xem lại"], coverUrl: null });
  expect(await actions.saveItem(null, input, [])).toMatchObject({ ok: false, error: expect.stringContaining("cùng tên") });
  expect(await actions.saveItem(null, { ...input, title: " " }, [])).toMatchObject({ ok: false, fields: { title: "Cần có tên tác phẩm" } });
});

it("counts every tap, stops at the total and can be undone", async () => {
  const { id } = await find("Arcane");
  await actions.advanceItem(id);
  await Promise.all([actions.advanceItem(id), actions.advanceItem(id)]);
  expect(await find("Arcane")).toMatchObject({ progress: 3, status: "COMPLETED" });
  await actions.advanceItem(id);
  expect((await find("Arcane")).progress).toBe(3);
  expect(await db.activityLog.count({ where: { itemId: id, type: "PROGRESS" } })).toBe(3);

  await actions.restoreProgress(id, { progress: 2, status: "IN_PROGRESS" });
  expect(await find("Arcane")).toMatchObject({ progress: 2, status: "IN_PROGRESS" });
  expect(await db.activityLog.count({ where: { itemId: id, type: "PROGRESS" } })).toBe(2);
});

it("manages collections without touching the works in them", async () => {
  const { id } = await find("Arcane");
  const created = await actions.saveCollection(null, { name: "Art", description: "" });
  if (!created.ok) throw new Error(created.error);
  expect(await actions.saveCollection(null, { name: "Art" })).toMatchObject({ ok: false });
  await actions.setCollectionItems(created.data, [id]);
  expect((await find("Arcane")).collectionIds).toEqual([created.data]);
  await actions.deleteCollection(created.data);
  expect((await find("Arcane")).collectionIds).toEqual([]);
});

it("imports new works, updates or keeps existing ones, and links collections", async () => {
  const row = (over: object) => ({ item: itemSchema.parse({ ...input, ...over }), collections: ["Nhập"] });
  const rows = [row({ rating: 10 }), row({ title: "Bone", format: "COMIC" })];
  const collections = [{ name: "Nhập", description: "từ file" }];

  expect(await actions.importLibrary({ rows, collections, onDuplicate: "skip" })).toMatchObject({ data: { created: 1, updated: 0, skipped: 1 } });
  expect((await find("Arcane")).rating).toBeNull();
  expect(await actions.importLibrary({ rows, collections, onDuplicate: "update" })).toMatchObject({ data: { created: 0, updated: 2 } });
  expect(await find("Arcane")).toMatchObject({ rating: 10, collectionIds: [expect.any(String)] });
  expect(await queries.getCollections()).toMatchObject([{ name: "Nhập", description: "từ file" }]);
});

it("explains when a work is already gone", async () => {
  const { id } = await find("Bone");
  expect(await actions.deleteItem(id)).toMatchObject({ ok: true });
  expect(await actions.deleteItem(id)).toMatchObject({ ok: false, error: expect.stringContaining("không còn tồn tại") });
});

it("loads the sample library once", async () => {
  const first = await actions.loadSampleLibrary();
  expect(first).toMatchObject({ ok: true, data: 23 }); // Arcane is already there
  expect(await actions.loadSampleLibrary()).toMatchObject({ ok: true, data: 0 });
});

it("seeds safely when two seeds run at once or a work was edited", async () => {
  const before = { items: await db.mediaItem.count(), logs: await db.activityLog.count(), links: await db.collectionItem.count() };
  const { id } = await find("Berserk");
  await db.mediaItem.update({ where: { id }, data: { progress: 200 } });
  await Promise.all([actions.loadSampleLibrary(), actions.loadSampleLibrary()]);
  expect({ items: await db.mediaItem.count(), logs: await db.activityLog.count(), links: await db.collectionItem.count() }).toEqual(before);
  expect((await find("Berserk")).progress).toBe(200);
});
