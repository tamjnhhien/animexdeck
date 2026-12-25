import { execFileSync } from "node:child_process";
import { createTestDatabase } from "./test-database";

/** A fresh database for the browser tests, seeded twice to prove that seeding again adds nothing. */
async function main() {
  const url = await createTestDatabase("animexdeck_e2e_test");
  const seed = () =>
    execFileSync(process.execPath, ["node_modules/tsx/dist/cli.mjs", "prisma/seed.ts"], {
      env: { ...process.env, DATABASE_URL: url },
      encoding: "utf8",
    });
  console.log(seed().trim());
  const again = seed().trim();
  if (!again.includes("nothing added")) throw new Error(`Seeding twice changed the data: ${again}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
