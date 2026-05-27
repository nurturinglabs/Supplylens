import type { DocumentChunk } from "./types";

const MAX_CHUNK_CHARS = 2000;
const OVERLAP_CHARS = 800;

interface ChunkMetadata {
  documentId: string;
  supplierName: string;
  documentType: string;
}

export function chunkDocument(
  text: string,
  metadata: ChunkMetadata,
): DocumentChunk[] {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: DocumentChunk[] = [];
  let buffer: string[] = [];
  let bufferLen = 0;
  let chunkIndex = 0;

  const emit = () => {
    if (buffer.length === 0) return;
    chunks.push({
      id: `${metadata.documentId}-${chunkIndex}`,
      documentId: metadata.documentId,
      supplierName: metadata.supplierName,
      documentType: metadata.documentType,
      chunkIndex,
      text: buffer.join("\n\n"),
    });
    chunkIndex++;
  };

  for (const para of paragraphs) {
    const paraLen = para.length + 2;
    if (bufferLen + paraLen > MAX_CHUNK_CHARS && buffer.length > 0) {
      emit();
      const tail: string[] = [];
      let tailLen = 0;
      for (let i = buffer.length - 1; i >= 0; i--) {
        const nextLen = tailLen + buffer[i].length + 2;
        if (nextLen > OVERLAP_CHARS && tail.length > 0) break;
        tail.unshift(buffer[i]);
        tailLen = nextLen;
      }
      buffer = tail;
      bufferLen = tailLen;
    }
    buffer.push(para);
    bufferLen += paraLen;
  }

  emit();
  return chunks;
}
