import type { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError, contentType, refreshPages, respond } from "@/lib/api";
import { writeImport } from "@/lib/library";
import { getItems } from "@/lib/queries";
import { itemKey, parseImport } from "@/lib/transfer";

const MAX_BYTES = 3_000_000;
const flag = z.enum(["true", "false"]).default("false").transform((value) => value === "true");
const optionsSchema = z.object({
  dryRun: flag,
  skipInvalid: flag,
  onDuplicate: z.enum(["update", "skip"]).default("update"),
});

/** The body is the file itself. Any invalid row stops the import unless skipInvalid=true. */
export async function POST(request: NextRequest) {
  return respond(async () => {
    const { dryRun, skipInvalid, onDuplicate } = optionsSchema.parse(Object.fromEntries(request.nextUrl.searchParams));
    const format = { "application/json": "json", "text/csv": "csv" }[contentType(request)] as "json" | "csv" | undefined;
    if (!format) throw new ApiError(415, "Gửi file với Content-Type: application/json hoặc text/csv.");
    if (Number(request.headers.get("content-length")) > MAX_BYTES) throw new ApiError(413, "File lớn hơn 3 MB.");
    const text = await request.text();
    if (Buffer.byteLength(text) > MAX_BYTES) throw new ApiError(413, "File lớn hơn 3 MB.");

    const { rows, collections, errors } = parseImport(text, format);
    if (dryRun) {
      const existing = new Set((await getItems()).map(itemKey));
      const duplicates = rows.filter((row) => existing.has(itemKey(row.item))).length;
      return Response.json({
        dryRun: true,
        created: rows.length - duplicates,
        updated: onDuplicate === "update" ? duplicates : 0,
        skipped: onDuplicate === "skip" ? duplicates : 0,
        errors,
      });
    }
    if (errors.length && !skipInvalid) {
      throw new ApiError(400, "File có mục không hợp lệ nên chưa có gì được lưu.", errors);
    }
    const result = await writeImport({ rows, collections, onDuplicate });
    refreshPages();
    return Response.json({ dryRun: false, ...result, errors });
  });
}
