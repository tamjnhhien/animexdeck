import type { NextRequest } from "next/server";
import { refreshPages, respond } from "@/lib/api";
import { advanceProgress } from "@/lib/library";
import { getItem } from "@/lib/queries";

/** +1 episode or chapter; stops at the total. */
export async function POST(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return respond(async () => {
    const { id } = await params;
    await getItem(id);
    await advanceProgress(id);
    refreshPages();
    return Response.json(await getItem(id));
  });
}
