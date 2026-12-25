import type { NextRequest } from "next/server";
import { ApiError, readJsonBody, refreshPages, respond } from "@/lib/api";
import { db } from "@/lib/db";
import { writeItem } from "@/lib/library";
import { getItem } from "@/lib/queries";

type Context = { params: Promise<{ id: string }> };

export async function GET(_: NextRequest, { params }: Context) {
  return respond(async () => Response.json(await getItem((await params).id)));
}

/** Changes only the fields that are sent; the result is validated as a whole. */
export async function PATCH(request: NextRequest, { params }: Context) {
  return respond(async () => {
    const { id } = await params;
    const changes = await readJsonBody(request);
    if (typeof changes !== "object" || changes === null || Array.isArray(changes)) {
      throw new ApiError(400, "Gửi một object JSON chứa các trường cần đổi.");
    }
    await writeItem(id, { ...(await getItem(id)), ...changes });
    refreshPages();
    return Response.json(await getItem(id));
  });
}

export async function DELETE(_: NextRequest, { params }: Context) {
  return respond(async () => {
    await db.mediaItem.delete({ where: { id: (await params).id } });
    refreshPages();
    return new Response(null, { status: 204 });
  });
}
