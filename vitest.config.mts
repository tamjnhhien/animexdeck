import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const resolve = { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } };

export default defineConfig({
  test: {
    projects: [
      { resolve, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      {
        resolve,
        // Needs PostgreSQL: `docker compose up -d db`, or point TEST_DATABASE_SERVER at another server.
        test: { name: "api", include: ["tests/api/**/*.test.ts"], setupFiles: ["tests/api/setup.ts"], hookTimeout: 60_000 },
      },
    ],
  },
});
