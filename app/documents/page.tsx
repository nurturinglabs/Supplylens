import { Header } from "@/components/header";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

interface DocSummary {
  documentId: string;
  supplierName: string;
  documentType: string;
  chunkCount: number;
}

async function getDocuments(): Promise<DocSummary[]> {
  const { data, error } = await supabase
    .from("supplylens_document_chunks")
    .select("document_id, supplier_name, document_type")
    .order("document_id");
  if (error) throw error;

  const map = new Map<string, DocSummary>();
  for (const row of (data ?? []) as Array<{
    document_id: string;
    supplier_name: string;
    document_type: string;
  }>) {
    const existing = map.get(row.document_id);
    if (existing) {
      existing.chunkCount++;
    } else {
      map.set(row.document_id, {
        documentId: row.document_id,
        supplierName: row.supplier_name,
        documentType: row.document_type,
        chunkCount: 1,
      });
    }
  }
  return Array.from(map.values());
}

const BADGE_CLASSES: Record<string, string> = {
  Contract: "bg-supply-50 text-supply-800 ring-supply-200",
  SLA: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  Compliance: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  AuditReport: "bg-amber-50 text-amber-700 ring-amber-200",
  SpecSheet: "bg-slate-100 text-slate-700 ring-slate-200",
};

export default async function DocumentsPage() {
  const documents = await getDocuments();
  const totalChunks = documents.reduce((sum, d) => sum + d.chunkCount, 0);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <div className="mb-8 flex items-end justify-between border-b border-slate-200 pb-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-supply-700">
              Corpus
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-supply-950">
              Indexed documents
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              {documents.length}{" "}
              {documents.length === 1 ? "document" : "documents"} ·{" "}
              {totalChunks} vector chunks · Embeddings via{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">
                text-embedding-3-small
              </code>
            </p>
          </div>
        </div>
        {documents.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 shadow-card">
            No documents yet. Run{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">
              npm run ingest
            </code>{" "}
            to load the corpus.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {documents.map((d) => (
              <DocumentCard key={d.documentId} doc={d} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function DocumentCard({ doc }: { doc: DocSummary }) {
  const badge =
    BADGE_CLASSES[doc.documentType] ??
    "bg-slate-100 text-slate-700 ring-slate-200";
  return (
    <div className="group rounded-lg border border-slate-200 bg-white p-5 shadow-card transition-all hover:-translate-y-px hover:border-supply-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[15px] font-semibold leading-tight text-supply-950">
          {doc.supplierName}
        </h3>
        <span
          className={`inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider ring-1 ring-inset ${badge}`}
        >
          {doc.documentType}
        </span>
      </div>
      <p className="mt-3 font-mono text-[11px] text-slate-500">
        {doc.documentId}.txt
      </p>
      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-[11px] text-slate-500">
          {doc.chunkCount} {doc.chunkCount === 1 ? "chunk" : "chunks"}
        </span>
        <span className="block h-1.5 w-1.5 rounded-full bg-supply-600 opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
    </div>
  );
}
