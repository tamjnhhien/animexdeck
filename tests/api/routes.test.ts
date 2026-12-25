import { readFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as exportFile } from "@/app/api/export/route";
import { GET as health } from "@/app/api/health/route";
import { POST as importFile } from "@/app/api/import/route";
import * as item from "@/app/api/items/[id]/route";
import { POST as advance } from "@/app/api/items/[id]/progress/route";
import * as list from "@/app/api/items/route";
import { db } from "@/lib/db";
import type { Item } from "@/lib/media";
import { proxy } from "@/proxy";

const request = (path: string, init?: { method?: string; body?: string; headers?: Record<string, string> }) =>
  new NextRequest(`http://localhost${path}`, init);
const json = (path: string, method: string, body: unknown) =>
  request(path, { method, body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });
const at = (id: string) => ({ params: Promise.resolve({ id }) });
const upload = (query: string, body: string, type = "text/csv") =>
  importFile(request(`/api/import?${query}`, { method: "POST", body, headers: { "Content-Type": type } }));

const akira = { title: "Akira", format: "MANGA", status: "IN_PROGRESS", progress: 118, total: 120, rating: 10, genres: ["Sci-fi"], tags: ["bản in"] };
const create = async (over = {}): Promise<Item> => (await list.POST(json("/api/items", "POST", { ...akira, ...over }))).json();

beforeEach(async () => {
  await db.collection.deleteMany();
  await db.mediaItem.deleteMany();
});

it("reports health", async () => {
  expect((await health()).status).toBe(200);
});

describe("items", () => {
  it("creates, reads, changes and deletes a work", async () => {
    const created = await list.POST(json("/api/items", "POST", akira));
    expect(created.status).toBe(201);
    const { id } = await created.json();
    expect(created.headers.get("location")).toBe(`/api/items/${id}`);
    expect(await (await item.GET(request("/"), at(id))).json()).toMatchObject({ ...akira, kind: "COMIC" });

    const changed = await item.PATCH(json("/", "PATCH", { rating: 9 }), at(id));
    expect(await changed.json()).toMatchObject({ title: "Akira", progress: 118, rating: 9, tags: ["bản in"] });

    expect((await item.DELETE(request("/"), at(id))).status).toBe(204);
    expect((await item.GET(request("/"), at(id))).status).toBe(404);
  });

  it("advances to the total and stays there", async () => {
    const { id } = await create();
    const states = [];
    for (let i = 0; i < 3; i++) states.push(await (await advance(request("/"), at(id))).json());
    expect(states.map((state) => [state.progress, state.status])).toEqual([[119, "IN_PROGRESS"], [120, "COMPLETED"], [120, "COMPLETED"]]);
  });

  it("filters by several facets", async () => {
    await create();
    await create({ title: "Arcane", format: "CARTOON", rating: 7, progress: 0, total: 18, tags: [] });
    const titles = async (query: string) => (await (await list.GET(request(`/api/items?${query}`))).json()).items.map((entry: Item) => entry.title);
    expect(await titles("genre=Sci-fi&sort=title")).toEqual(["Akira", "Arcane"]);
    expect(await titles("genre=Sci-fi&kind=COMIC&minRating=8")).toEqual(["Akira"]);
    expect(await titles("tag=bản in&status=PLANNED")).toEqual([]);
  });

  it("explains invalid requests", async () => {
    expect((await list.GET(request("/api/items?status=NOPE"))).status).toBe(400);
    const invalid = await list.POST(json("/api/items", "POST", { ...akira, progress: -1 }));
    expect(invalid.status).toBe(400);
    expect((await invalid.json()).details).toEqual([{ field: "progress", message: "Tiến độ phải là số nguyên từ 0" }]);
    const broken = request("/api/items", { method: "POST", body: "{oops", headers: { "Content-Type": "application/json" } });
    expect((await list.POST(broken)).status).toBe(400);
    expect((await list.POST(request("/api/items", { method: "POST", body: "{}" }))).status).toBe(415);

    const { id } = await create();
    expect((await list.POST(json("/api/items", "POST", akira))).status).toBe(409);
    expect((await item.PATCH(json("/", "PATCH", { progress: 999 }), at(id))).status).toBe(400);
    expect((await item.PATCH(json("/", "PATCH", []), at(id))).status).toBe(400);
  });

  it("answers 404 for works that do not exist", async () => {
    expect((await item.GET(request("/"), at("missing"))).status).toBe(404);
    expect((await item.PATCH(json("/", "PATCH", { rating: 1 }), at("missing"))).status).toBe(404);
    expect((await item.DELETE(request("/"), at("missing"))).status).toBe(404);
    expect((await advance(request("/"), at("missing"))).status).toBe(404);
  });
});

describe("import", () => {
  const sampleJson = readFileSync("fixtures/animexdeck-sample.json", "utf8");
  const sampleCsv = readFileSync("fixtures/animexdeck-sample.csv", "utf8");
  const invalidCsv = readFileSync("fixtures/import-invalid-cases.csv", "utf8");

  it("previews without saving, then saves the same numbers", async () => {
    expect(await (await upload("dryRun=true", sampleJson, "application/json")).json()).toMatchObject({ created: 24, updated: 0, errors: [] });
    expect(await db.mediaItem.count()).toBe(0);
    expect(await (await upload("", sampleJson, "application/json")).json()).toMatchObject({ created: 24, updated: 0, skipped: 0 });
    expect(await db.collection.count()).toBe(4);
    expect(await (await upload("dryRun=true&onDuplicate=skip", sampleJson, "application/json")).json()).toMatchObject({ created: 0, skipped: 24 });
    expect(await (await upload("", sampleCsv)).json()).toMatchObject({ created: 10 });
  });

  it("updates or keeps works that are already there", async () => {
    const { id } = await create();
    const csv = "title,format,status,progress,total,rating\nAkira,MANGA,COMPLETED,120,120,5";
    expect(await (await upload("onDuplicate=skip", csv)).json()).toMatchObject({ created: 0, updated: 0, skipped: 1 });
    expect((await db.mediaItem.findUniqueOrThrow({ where: { id } })).rating).toBe(10);
    expect(await (await upload("onDuplicate=update", csv)).json()).toMatchObject({ updated: 1 });
    expect((await db.mediaItem.findUniqueOrThrow({ where: { id } })).rating).toBe(5);
  });

  it("saves nothing when a row is invalid, unless told to skip it", async () => {
    const refused = await upload("", invalidCsv);
    expect(refused.status).toBe(400);
    expect((await refused.json()).details).toHaveLength(19);
    expect(await db.mediaItem.count()).toBe(0);
    expect(await (await upload("skipInvalid=true", invalidCsv)).json()).toMatchObject({ created: 1 });
    expect((await db.mediaItem.findMany()).map((entry) => entry.title)).toEqual(["Hợp lệ để đối chiếu"]);
  });

  it("rolls everything back when saving fails halfway", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    // Fails on the last table an import writes to, after the works were inserted.
    await db.$executeRawUnsafe('ALTER TABLE "CollectionItem" ADD CONSTRAINT "fail" CHECK (false) NOT VALID');
    try {
      expect((await upload("", sampleJson, "application/json")).status).toBe(500);
    } finally {
      await db.$executeRawUnsafe('ALTER TABLE "CollectionItem" DROP CONSTRAINT "fail"');
    }
    expect([await db.mediaItem.count(), await db.collection.count(), await db.activityLog.count()]).toEqual([0, 0, 0]);
  });

  it("explains files and options it cannot use", async () => {
    expect((await upload("", "{oops", "application/json")).status).toBe(400);
    expect((await upload("", "name\nA")).status).toBe(400);
    expect((await upload("dryRun=maybe", sampleCsv)).status).toBe(400);
    expect((await upload("", sampleCsv, "text/plain")).status).toBe(415);
    expect((await upload("", "x".repeat(3_000_001))).status).toBe(413);
  });
});

describe("export", () => {
  beforeEach(async () => {
    await create({ note: "=1+1" });
    await create({ title: "Arcane", format: "CARTOON", progress: 0 });
  });

  it("sends everything or only what the filters match", async () => {
    const all = await exportFile(request("/api/export?format=json"));
    expect(all.headers.get("content-disposition")).toMatch(/attachment; filename="animexdeck-.*\.json"/);
    expect((await all.json()).items).toHaveLength(2);
    const some = await (await exportFile(request("/api/export?format=json&type=CARTOON"))).json();
    expect(some.items.map((entry: Item) => entry.title)).toEqual(["Arcane"]);
  });

  it("escapes formulas and comes back in unchanged", async () => {
    const csv = await (await exportFile(request("/api/export?format=csv"))).text();
    expect(csv).toContain(",'=1+1,");
    expect(await (await upload("", csv)).json()).toMatchObject({ updated: 2, errors: [] });
    expect((await db.mediaItem.findFirstOrThrow({ where: { title: "Akira" } })).note).toBe("=1+1");
  });

  it("refuses other formats and filters", async () => {
    expect((await exportFile(request("/api/export?format=xml"))).status).toBe(400);
    expect((await exportFile(request("/api/export?format=csv&sort=random"))).status).toBe(400);
  });
});

describe("access", () => {
  const auth = (password: string) => ({ Authorization: `Basic ${Buffer.from(`me:${password}`).toString("base64")}` });

  it("refuses writes from other sites", () => {
    expect(proxy(request("/api/items", { method: "POST", headers: { "Sec-Fetch-Site": "cross-site" } })).status).toBe(403);
    expect(proxy(request("/api/items", { method: "POST", headers: { "Sec-Fetch-Site": "same-origin" } })).status).toBe(200);
  });

  it("asks for the password when one is set", () => {
    vi.stubEnv("ANIMEXDECK_PASSWORD", "mật khẩu");
    expect(proxy(request("/api/export")).status).toBe(401);
    expect(proxy(request("/api/export", { headers: auth("sai") })).status).toBe(401);
    expect(proxy(request("/api/export", { headers: auth("mật khẩu") })).status).toBe(200);
    vi.unstubAllEnvs();
  });
});
