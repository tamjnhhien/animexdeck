import type { NextRequest } from "next/server";
import { ApiError, readFilters, respond } from "@/lib/api";
import { filterItems } from "@/lib/filters";
import { getCollections, getItems } from "@/lib/queries";
import { toCsv, toJson } from "@/lib/transfer";

/** Everything, or only what matches the library's filter parameters. */
export async function GET(request: NextRequest) {
  return respond(async () => {
    const params = request.nextUrl.searchParams;
    const format = params.get("format") ?? "json";
    if (format !== "json" && format !== "csv") throw new ApiError(400, "format phải là json hoặc csv.");
    // Here `format` is the file type, so the library's facet of that name is sent as `type`.
    const filterParams = new URLSearchParams(params);
    filterParams.delete("format");
    for (const type of params.getAll("type")) filterParams.append("format", type);

    const [all, collections] = await Promise.all([getItems(), getCollections()]);
    const items = filterItems(all, readFilters(filterParams));
    // A filtered file only describes the collections its works are in.
    const used = items.length === all.length ? collections : collections.filter((c) => items.some((item) => item.collectionIds.includes(c.id)));
    const date = new Date().toISOString().slice(0, 10);
    return new Response(format === "json" ? toJson(items, used) : toCsv(items, used), {
      headers: {
        "Content-Type": format === "json" ? "application/json; charset=utf-8" : "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="animexdeck-${date}.${format}"`,
        "Cache-Control": "no-store",
      },
    });
  });
}
