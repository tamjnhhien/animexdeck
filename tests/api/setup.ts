import { basename } from "node:path";
import { afterAll, beforeAll, expect, vi } from "vitest";
import { createTestDatabase } from "../../scripts/test-database";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

// Every test file gets its own database, so files can run at the same time.
beforeAll(async () => {
  const file = basename(expect.getState().testPath!, ".test.ts");
  process.env.DATABASE_URL = await createTestDatabase(`animexdeck_${file}_test`);
});

afterAll(async () => {
  const { db } = await import("@/lib/db");
  await db.$disconnect();
});
