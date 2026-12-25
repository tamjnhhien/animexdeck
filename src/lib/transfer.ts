import Papa from "papaparse";
import { z } from "zod";
import type { CollectionSummary, Item } from "./media";
import { collectionSchema, importRowSchema, MAX_ROWS, type ImportRow } from "./schemas";

/** Export and import formats. Pure, so the browser can preview a file before anything is saved. */

const COLUMNS = [
  "title", "originalTitle", "format", "status", "progress", "total", "rating",
  "creator", "year", "genres", "tags", "note", "coverUrl", "collections",
] as const;

const LIST_SEPARATOR = "|";
// Spreadsheets run cells that start with these as formulas, some after skipping spaces or in full-width form.
const FORMULA_START = /^(\s*[=+\-@＝＋－＠]|[\t\r\n])/;

export const isFormula = (cell: string) => FORMULA_START.test(cell);

function toRecord(item: Item, names: Map<string, string>) {
  return {
    title: item.title,
    originalTitle: item.originalTitle,
    format: item.format,
    status: item.status,
    progress: item.progress,
    total: item.total,
    rating: item.rating,
    creator: item.creator,
    year: item.year,
    genres: item.genres,
    tags: item.tags,
    note: item.note,
    coverUrl: item.coverUrl,
    collections: item.collectionIds.flatMap((id) => names.get(id) ?? []),
  };
}

const TEXT_COLUMNS = ["title", "originalTitle", "creator", "genres", "tags", "note", "coverUrl", "collections"] as const;

const nameMap = (collections: CollectionSummary[]) => new Map(collections.map((c) => [c.id, c.name]));

export function toJson(items: Item[], collections: CollectionSummary[]) {
  const names = nameMap(collections);
  return JSON.stringify(
    {
      app: "animexdeck",
      version: 1,
      exportedAt: new Date().toISOString(),
      collections: collections.map(({ name, description }) => ({ name, description })),
      items: items.map((item) => toRecord(item, names)),
    },
    null,
    2,
  );
}

/** A leading apostrophe makes spreadsheets show the cell as text. */
export const escapeCell = (value: string) => (isFormula(value) || value.startsWith("'") ? `'${value}` : value);

/** Undoes escapeCell and leaves ordinary leading apostrophes, as in 'Tis, alone. */
export function unescapeCell(value: string) {
  const rest = value.slice(1);
  return value.startsWith("'") && (isFormula(rest) || rest.startsWith("'")) ? rest : value;
}

export function toCsv(items: Item[], collections: CollectionSummary[]) {
  const names = nameMap(collections);
  const data = items.map((item) => {
    const record = toRecord(item, names);
    return COLUMNS.map((column) => {
      const value = record[column];
      return escapeCell(Array.isArray(value) ? value.join(LIST_SEPARATOR) : String(value ?? ""));
    });
  });
  // The BOM makes Excel read Vietnamese and Japanese text as UTF-8.
  return "\uFEFF" + Papa.unparse({ fields: [...COLUMNS], data });
}

export type ImportError = { row: number; title: string; messages: string[] };
export type ParsedImport = {
  rows: ImportRow[];
  collections: z.output<typeof collectionSchema>[];
  errors: ImportError[];
};

export class ImportFileError extends Error {}

export function parseImport(text: string, format: "json" | "csv"): ParsedImport {
  const { records, collections, problems } = format === "json" ? readJson(text) : readCsv(text);
  if (records.length === 0) throw new ImportFileError("File không có tác phẩm nào.");
  if (records.length > MAX_ROWS) throw new ImportFileError(`File có hơn ${MAX_ROWS} tác phẩm. Tách thành nhiều file nhỏ.`);

  const rows: ImportRow[] = [];
  const errors: ImportError[] = [];
  const seen = new Map<string, number>();

  records.forEach((record, index) => {
    const row = index + 1;
    const { collections: inCollections = [], ...item } = (record ?? {}) as Record<string, unknown>;
    const result = importRowSchema.safeParse({ item, collections: inCollections });
    const title = typeof item.title === "string" && item.title.trim() ? item.title.trim() : "(không có tên)";
    const problem = problems.get(index);
    if (!result.success || problem) {
      const invalid = result.error?.issues.map((issue) => issue.message) ?? [];
      errors.push({ row, title, messages: [...new Set([...(problem ?? []), ...invalid])] });
      return;
    }
    const key = itemKey(result.data.item);
    const first = seen.get(key);
    if (first) {
      errors.push({ row, title, messages: [`Trùng với mục ${first} trong cùng file`] });
      return;
    }
    seen.set(key, row);
    rows.push(result.data);
  });

  return { rows, collections, errors };
}

export function itemKey(item: { title: string; format: string }) {
  return `${item.format}\u0000${item.title}`;
}

type Records = {
  records: unknown[];
  collections: ParsedImport["collections"];
  /** Problems found in the raw cells, by record index. */
  problems: Map<number, string[]>;
};

function readJson(text: string): Records {
  let raw: unknown;
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    throw new ImportFileError("File JSON không đọc được. Kiểm tra lại cú pháp hoặc xuất lại từ AnimexDeck.");
  }
  const parsed = z
    .object({ items: z.array(z.unknown()), collections: z.array(collectionSchema).default([]) })
    .safeParse(raw);
  if (!parsed.success) {
    throw new ImportFileError('File JSON cần có danh sách "items" theo định dạng của AnimexDeck.');
  }
  return { records: parsed.data.items, collections: parsed.data.collections, problems: new Map() };
}

function readCsv(text: string): Records {
  const { data, meta, errors } = Papa.parse<Record<string, string>>(text.replace(/^\uFEFF/, ""), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim(),
  });
  const missing = ["title", "format", "status"].filter((column) => !meta.fields?.includes(column));
  if (missing.length) throw new ImportFileError(`File CSV thiếu cột: ${missing.join(", ")}.`);
  const broken = errors.find((error) => error.type === "Quotes");
  if (broken) throw new ImportFileError(`File CSV có dấu ngoặc kép chưa đóng ở dòng ${(broken.row ?? 0) + 2}.`);

  const problems = new Map<number, string[]>();
  const records = data.map((cells, index) => {
    // Exports escape these cells, so a bare formula was put there by something else.
    const formulas = TEXT_COLUMNS.filter((column) => isFormula(cells[column] ?? ""));
    // More cells than headers: usually an unquoted comma, so every later column is shifted.
    if ("__parsed_extra" in cells) problems.set(index, ["Dòng có nhiều ô hơn số cột. Đặt giá trị chứa dấu phẩy trong dấu ngoặc kép"]);
    else if (formulas.length) {
      problems.set(index, [`Ô ${formulas.join(", ")} bắt đầu như công thức bảng tính. Nếu đúng là văn bản, thêm dấu ' ở đầu ô`]);
    }
    const get = (column: string) => unescapeCell(cells[column] ?? "").trim();
    // Non-numeric text becomes NaN, which the schema reports as an error.
    const number = (column: string) => (get(column) === "" ? null : Number(get(column)));
    const list = (column: string) => get(column).split(LIST_SEPARATOR).map((s) => s.trim()).filter(Boolean);
    return {
      title: get("title"),
      originalTitle: get("originalTitle"),
      format: get("format").toUpperCase(),
      status: get("status").toUpperCase(),
      progress: number("progress") ?? 0,
      total: number("total"),
      rating: number("rating"),
      creator: get("creator"),
      year: number("year"),
      genres: list("genres"),
      tags: list("tags"),
      note: get("note"),
      coverUrl: get("coverUrl"),
      collections: list("collections"),
    };
  });

  return { records, collections: [], problems };
}
