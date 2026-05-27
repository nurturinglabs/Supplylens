import { config } from "dotenv";
import path from "node:path";

config({ path: path.resolve(process.cwd(), ".env.local") });

async function main() {
  const { default: OpenAI } = await import("openai");
  const { supabase } = await import("../lib/supabase");

  const queries = [
    "Which suppliers are ISO 9001 certified?",
    "Which suppliers have force majeure clauses covering geopolitical events?",
    "What is the lead time SLA for our semiconductor supplier?",
  ];

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  for (const q of queries) {
    console.log(`\n=== Query: ${q}`);
    const emb = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: q,
    });
    const { data, error } = await supabase.rpc("supplylens_match_documents", {
      query_embedding: emb.data[0].embedding,
      match_threshold: 0,
      match_count: 10,
    });
    if (error) {
      console.error("RPC error:", error);
      continue;
    }
    console.log("Top 10 similarities (threshold=0):");
    for (const row of (data ?? []) as Array<{
      similarity: number;
      supplier_name: string;
      document_type: string;
      chunk_index: number;
    }>) {
      console.log(
        `  ${row.similarity.toFixed(3)}  ${row.supplier_name} — ${row.document_type} [chunk ${row.chunk_index}]`,
      );
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
