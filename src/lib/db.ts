import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { requireDatabaseUrl } from "./database-url";

const globalForDb = globalThis as unknown as { db?: PrismaClient };

function client() {
  // Survives hot reloads in development without opening a new connection each time.
  return (globalForDb.db ??= new PrismaClient({ adapter: new PrismaPg({ connectionString: requireDatabaseUrl() }) }));
}

/** Connects on first use, so the app can be built without a database. */
export const db = new Proxy({} as PrismaClient, {
  get: (_, key) => {
    const value = Reflect.get(client(), key);
    return typeof value === "function" ? value.bind(client()) : value;
  },
});
