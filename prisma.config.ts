import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrations need a direct connection; poolers such as PgBouncer break them.
const url = process.env.DIRECT_URL || process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // `prisma generate` and `prisma validate` work without a database.
  datasource: { url: url ?? "postgresql://not-configured" },
});
