import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** For Docker, load balancers and deploy checks: healthy means the database has the app's tables. */
export async function GET() {
  try {
    await db.mediaItem.findFirst({ select: { id: true } });
    return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Health check failed:", error);
    return Response.json({ status: "error", database: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
