export type DocumentType =
  | "Contract"
  | "SLA"
  | "Compliance"
  | "AuditReport"
  | "SpecSheet";

export interface SupplierDocument {
  id: string;
  filename: string;
  supplierName: string;
  documentType: DocumentType;
  uploadedAt: string;
  chunkCount: number;
}

export interface DocumentChunk {
  id: string;
  documentId: string;
  supplierName: string;
  documentType: string;
  pageNumber?: number;
  chunkIndex: number;
  text: string;
}

export interface Citation {
  documentId: string;
  documentName: string;
  supplierName: string;
  documentType: string;
  chunkText: string;
  relevanceScore: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  answerFound: boolean;
  createdAt: string;
}

export interface ChatSession {
  id: string;
  messages: ChatMessage[];
  createdAt: string;
}
