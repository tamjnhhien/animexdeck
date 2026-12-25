import { execFileSync } from "node:child_process";
import { Client } from "pg";

const DEFAULT_SERVER = "postgresql://animexdeck:animexdeck@localhost:5438/postgres";

/** Recreates an empty, migrated database on the test server and returns its URL. */
export async function createTestDatabase(name: string) {
  // The name is the guard: nothing but a throwaway database can be dropped here.
  if (!/^animexdeck_[a-z0-9_]+_test$/.test(name)) throw new Error(`Not a test database name: ${name}`);
  const url = new URL(process.env.TEST_DATABASE_SERVER ?? DEFAULT_SERVER);

  const admin = new Client({ connectionString: url.href });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();

  url.pathname = `/${name}`;
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: url.href, DIRECT_URL: "", DATABASE_URL_UNPOOLED: "" },
    stdio: ["ignore", "ignore", "inherit"],
  });
  return url.href;
}
