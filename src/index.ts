import { runAgent } from "./agent/runAgent.js";

async function main() {
  const query = process.argv.slice(2).join(" ").trim();

  if (!query) {
    console.error("Usage: npm run dev -- \"Datadogの障害状況を見て初動文を作って\"");
    process.exit(1);
  }

  const result = await runAgent(query);
  console.log("\n=== Agent Output ===\n");
  console.log(result);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
