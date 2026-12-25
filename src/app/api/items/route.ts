import type { NextRequest } from "next/server";
import { readFilters, readJsonBody, refreshPages, respond } from "@/lib/api";
import { filterItems } from "@/lib/filters";
import { writeItem } from "@/lib/library";
import { getItem, getItems } from "@/lib/queries";

export async function GET(request: NextRequest) {
  return respond(async () => {
    const items = filterItems(await getItems(), readFilters(request.nextUrl.searchParams));
    return Response.json({ items, count: items.length });
  });
}

export async function POST(request: NextRequest) {
  return respond(async () => {
    const id = await writeItem(null, await readJsonBody(request));
    refreshPages();
    return Response.json(await getItem(id), { status: 201, headers: { Location: `/api/items/${id}` } });
  });
}
