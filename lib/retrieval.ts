import OpenAI from "openai";
import { supabase } from "./supabase";
import type { Citation } from "./types";

const EMBEDDING_MODEL = "text-embedding-3-small";
// text-embedding-3-small cosine scores cap around 0.65 for highly-relevant
// chunks. The PRD's 0.75 was calibrated for older models and filters out
// correct answers. 0.45 captures the top relevant chunks while still rejecting
// off-topic queries (which score ~0.2–0.3).
const MATCH_THRESHOLD = 0.45;
const DEFAULT_TOP_K = 5;

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface MatchRow {
  id: string;
  document_id: string;
  supplier_name: string;
  document_type: string;
  chunk_index: number;
  chunk_text: string;
  similarity: number;
}

export async function retrieveRelevantChunks(
  query: string,
  topK: number = DEFAULT_TOP_K,
): Promise<Citation[]> {
  const emb = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: query,
  });
  const queryEmbedding = emb.data[0].embedding;

  const { data, error } = await supabase.rpc("supplylens_match_documents", {
    query_embedding: queryEmbedding,
    match_threshold: MATCH_THRESHOLD,
    match_count: topK,
  });
  if (error) throw error;

  const rows = (data as MatchRow[] | null) ?? [];
  if (rows.length === 0) return [];

  return rows.map((row) => ({
    documentId: row.document_id,
    documentName: `${row.document_id}.txt`,
    supplierName: row.supplier_name,
    documentType: row.document_type,
    chunkText: row.chunk_text,
    relevanceScore: row.similarity,
  }));
}
