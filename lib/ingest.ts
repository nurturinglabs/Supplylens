import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import OpenAI from "openai";
import { supabase } from "./supabase";
import { chunkDocument } from "./chunking";
import type { DocumentType } from "./types";

const EMBEDDING_MODEL = "text-embedding-3-small";
const CORPUS_DIR = path.join(process.cwd(), "corpus");
const TABLE = "supplylens_document_chunks";

interface CorpusFileMeta {
  supplierName: string;
  documentType: DocumentType;
}

const CORPUS_MANIFEST: Record<string, CorpusFileMeta> = {
  "apex-semiconductor-contract.txt": {
    supplierName: "Apex Semiconductor Co.",
    documentType: "Contract",
  },
  "apex-semiconductor-sla.txt": {
    supplierName: "Apex Semiconductor Co.",
    documentType: "SLA",
  },
  "yangtze-precision-contract.txt": {
    supplierName: "Yangtze Precision Components",
    documentType: "Contract",
  },
  "yangtze-precision-sla.txt": {
    supplierName: "Yangtze Precision Components",
    documentType: "SLA",
  },
  "northstar-logistics-contract.txt": {
    supplierName: "NorthStar Logistics",
    documentType: "Contract",
  },
  "euromet-steel-compliance.txt": {
    supplierName: "EuroMet Steel GmbH",
    documentType: "Compliance",
  },
};

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function embedBatch(texts: string[]): Promise<number[][]> {
  const res = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: texts,
  });
  return res.data.map((d) => d.embedding);
}

export async function ingestFile(
  filename: string,
  meta: CorpusFileMeta,
): Promise<number> {
  const fullPath = path.join(CORPUS_DIR, filename);
  const text = await readFile(fullPath, "utf-8");
  const documentId = filename.replace(/\.txt$/, "");

  const chunks = chunkDocument(text, {
    documentId,
    supplierName: meta.supplierName,
    documentType: meta.documentType,
  });

  if (chunks.length === 0) return 0;

  const embeddings = await embedBatch(chunks.map((c) => c.text));

  const { error: delErr } = await supabase
    .from(TABLE)
    .delete()
    .eq("document_id", documentId);
  if (delErr) throw delErr;

  const rows = chunks.map((c, i) => ({
    document_id: c.documentId,
    supplier_name: c.supplierName,
    document_type: c.documentType,
    chunk_index: c.chunkIndex,
    chunk_text: c.text,
    embedding: embeddings[i],
  }));

  const { error: insErr } = await supabase.from(TABLE).insert(rows);
  if (insErr) throw insErr;

  return chunks.length;
}

export async function ingestAll(): Promise<void> {
  const files = await readdir(CORPUS_DIR);
  const txtFiles = files.filter((f) => f.endsWith(".txt")).sort();
  console.log(`Found ${txtFiles.length} .txt files in ${CORPUS_DIR}`);

  let totalChunks = 0;
  for (const filename of txtFiles) {
    const meta = CORPUS_MANIFEST[filename];
    if (!meta) {
      console.warn(`  skipped: ${filename} (not in CORPUS_MANIFEST)`);
      continue;
    }
    process.stdout.write(`  ${filename} ... `);
    const count = await ingestFile(filename, meta);
    console.log(`${count} chunks`);
    totalChunks += count;
  }

  console.log(`Done. ${totalChunks} chunks ingested into ${TABLE}.`);
}
