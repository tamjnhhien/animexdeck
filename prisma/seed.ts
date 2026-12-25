import "dotenv/config";
import { db } from "../src/lib/db";
import { seedLibrary } from "../src/lib/seed";

async function main() {
  const added = await seedLibrary(db);
  console.log(added ? `Seeded ${added} works.` : "Sample works are already there; nothing added.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
