import "dotenv/config";
import { requireDatabaseUrl } from "../src/lib/database-url";

// Runs before migrations so a missing or wrong URL fails with one readable line.
try {
  requireDatabaseUrl();
} catch (error) {
  console.error(`\n${(error as Error).message}\n`);
  process.exit(1);
}
