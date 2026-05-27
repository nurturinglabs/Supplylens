import { config } from "dotenv";
import path from "node:path";

config({ path: path.resolve(process.cwd(), ".env.local") });

async function main() {
  const { ingestAll } = await import("../lib/ingest");
  await ingestAll();
}

main().catch((err) => {
  console.error("\nIngest failed:");
  console.error(err);
  process.exit(1);
});
