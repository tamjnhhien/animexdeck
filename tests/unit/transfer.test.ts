import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Item } from "@/lib/media";
import { readSample } from "@/lib/sample";
import { escapeCell, ImportFileError, parseImport, toCsv, toJson, unescapeCell } from "@/lib/transfer";

const item: Item = {
  id: "1", title: 'Thép "đỏ", tập 1', originalTitle: "鋼の錬金術師", kind: "ANIMATION", format: "ANIME",
  status: "IN_PROGRESS", progress: 3, total: null, rating: 9, creator: "Bones", year: 2009,
  genres: ["Fantasy", "Action"], tags: ["bản in"], note: "- gạch đầu dòng\n- dòng hai", coverUrl: "https://example.com/a.jpg",
  updatedAt: "2026-01-01T00:00:00.000Z", collectionIds: ["c1"],
};
const collections = [{ id: "c1", name: "Yêu thích", description: "Mô tả" }];

describe.each(["json", "csv"] as const)("%s", (format) => {
  it("reads back what it exported", () => {
    const tricky = { ...item, id: "2", title: "=1+1", note: "'quoted" };
    const text = (format === "json" ? toJson : toCsv)([item, tricky], collections);
    const { rows, errors } = parseImport(text, format);
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({
      item: {
        title: item.title, originalTitle: item.originalTitle, format: "ANIME", status: "IN_PROGRESS", progress: 3,
        total: null, rating: 9, creator: "Bones", year: 2009, genres: item.genres, tags: item.tags, note: item.note, coverUrl: item.coverUrl,
      },
      collections: ["Yêu thích"],
    });
    expect(rows[1].item).toMatchObject({ title: "=1+1", note: "'quoted" });
  });
});

const FORMULAS = ["=1+1", "+1+1", "-1+1", "@SUM(1)", "\t=1+1", "\r=1+1", "\n=1+1", "  =1+1", "＝1+1", '=HYPERLINK("https://example.com")'];

describe("spreadsheet formulas", () => {
  it.each(FORMULAS)("are written as text: %j", (value) => {
    expect(escapeCell(value)).toBe(`'${value}`);
    expect(unescapeCell(escapeCell(value))).toBe(value);
  });
  it.each(["Akira", "Sci-fi", "a=b", "'Tis Time", "''", "'=1"])("leave ordinary text readable: %j", (value) => {
    expect(unescapeCell(escapeCell(value))).toBe(value);
  });
  it("keeps an apostrophe written by another program", () => expect(unescapeCell("'Tis Time")).toBe("'Tis Time"));

  it("are escaped in every text column of an export", () => {
    const bad = "=1+1";
    const csv = toCsv([{ ...item, title: bad, originalTitle: bad, creator: bad, note: bad, genres: [bad], tags: [bad] }], [{ ...collections[0], name: bad }]);
    expect(csv.split("\r\n")[1].split(",").filter((cell) => cell === `'${bad}`)).toHaveLength(7);
    expect(csv).not.toMatch(/(^|,)"?=/m);
  });
  it.each(FORMULAS)("are rejected on import unless escaped: %j", (value) => {
    const file = (cell: string) => `title,format,status,note\nA,ANIME,PLANNED,"${cell.replaceAll('"', '""')}"`;
    expect(parseImport(file(value), "csv")).toMatchObject({ rows: [], errors: [{ row: 1 }] });
    expect(parseImport(file(`'${value}`), "csv").rows[0].item.note).toBe(value.trim());
  });
});

describe("fixtures", () => {
  const read = (name: string) => readFileSync(`fixtures/${name}`, "utf8");

  it("has a sample library covering every status and at least 20 works", () => {
    const { rows, errors } = parseImport(read("animexdeck-sample.json"), "json");
    expect(errors).toEqual([]);
    expect(rows.length).toBeGreaterThanOrEqual(20);
    expect(new Set(rows.map((row) => row.item.status)).size).toBe(4);
    expect(readSample().items).toHaveLength(rows.length);
  });

  it("reads commas, quotes, line breaks and other scripts from the sample CSV", () => {
    const { rows, errors } = parseImport(read("animexdeck-sample.csv"), "csv");
    expect(errors).toEqual([]);
    const titles = rows.map((row) => row.item.title);
    expect(titles).toEqual(expect.arrayContaining(["I, Vampire", '"Oshi no Ko"', "+Anima", "Dế Mèn: Cuộc phiêu lưu tới xóm Lầy Lội"]));
    expect(rows.find((row) => row.item.title === "Tý Quậy")?.item.note).toContain("\n- đọc rất nhanh");
    expect(rows.find((row) => row.item.title === "Your Name.")?.item.originalTitle).toBe("君の名は。");
  });

  it("rejects every bad row in the invalid CSV", () => {
    const { rows, errors } = parseImport(read("import-invalid-cases.csv"), "csv");
    expect(rows.map((row) => row.item.title)).toEqual(["Hợp lệ để đối chiếu"]);
    expect(errors).toHaveLength(19);
    expect(errors.filter((error) => error.messages[0].includes("công thức"))).toHaveLength(7);
    expect(errors.find((error) => error.title === "Tập âm")?.messages).toEqual(["Tiến độ phải là số nguyên từ 0"]);
  });
});

it("reports bad rows by position and keeps the good ones", () => {
  const csv = "title,format,status,progress,total,rating\nA,ANIME,PLANNED,0,12,\nB,FILM,PLANNED,0,,\nC,MANGA,COMPLETED,abc,,\nD,MANGA,PLANNED,9,3,11\nA,ANIME,PLANNED,,,";
  const { rows, errors } = parseImport(csv, "csv");
  expect(rows.map((row) => row.item.title)).toEqual(["A"]);
  expect(errors.map((error) => error.row)).toEqual([2, 3, 4, 5]);
  expect(errors[1].messages).toEqual(["Tiến độ phải là số nguyên từ 0"]);
});

it("rejects files that are not an InkFrame export", () => {
  expect(() => parseImport("{oops", "json")).toThrow(ImportFileError);
  expect(() => parseImport('{"foo":1}', "json")).toThrow(ImportFileError);
  expect(() => parseImport("name,score\nA,1", "csv")).toThrow(/title, format, status/);
  expect(() => parseImport('{"items":[]}', "json")).toThrow(ImportFileError);
});

it("only accepts https covers", () => {
  const { errors } = parseImport(JSON.stringify({ items: [{ title: "A", format: "ANIME", status: "PLANNED", progress: 0, genres: [], coverUrl: "javascript:alert(1)" }] }), "json");
  expect(errors[0].messages[0]).toContain("https://");
});
