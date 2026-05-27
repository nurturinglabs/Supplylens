import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { retrieveRelevantChunks } from "@/lib/retrieval";
import type { ChatMessage, Citation } from "@/lib/types";

export const runtime = "nodejs";

const MODEL = "claude-sonnet-4-6";
const HISTORY_LIMIT = 6;
const MAX_TOKENS = 1024;
const TOP_K = 5;

const SYSTEM_PROMPT = `You are a supply chain intelligence assistant for an industrial automation company.
Answer questions using ONLY the provided supplier document excerpts.

Rules:
- Base every claim on the provided context. Quote specific clause numbers or section titles when relevant.
- If the context does not contain enough information to answer, respond with:
  "I couldn't find this information in the available supplier documents."
  Do NOT speculate or use outside knowledge.
- Keep answers concise and specific — supply chain analysts need facts, not prose.
- When multiple suppliers are relevant, address each separately.`;

const NOT_FOUND_TEXT =
  "I couldn't find this information in the available supplier documents.";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

interface RequestBody {
  query: string;
  conversationHistory?: ChatMessage[];
}

function buildContext(citations: Citation[]): string {
  return citations
    .map(
      (c, i) =>
        `[Source ${i + 1}] ${c.supplierName} — ${c.documentType} (${c.documentName})\n${c.chunkText}`,
    )
    .join("\n\n---\n\n");
}

function messageId(): string {
  return `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function POST(req: NextRequest) {
  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const query = body.query?.trim();
  if (!query) {
    return NextResponse.json({ error: "query is required" }, { status: 400 });
  }

  const history = body.conversationHistory ?? [];

  try {
    const citations = await retrieveRelevantChunks(query, TOP_K);

    if (citations.length === 0) {
      const message: ChatMessage = {
        id: messageId(),
        role: "assistant",
        content: NOT_FOUND_TEXT,
        citations: [],
        answerFound: false,
        createdAt: new Date().toISOString(),
      };
      return NextResponse.json({ message });
    }

    const priorMessages = history.slice(-HISTORY_LIMIT).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const userMessage = `Context from supplier documents:
${buildContext(citations)}

Question: ${query}`;

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      messages: [...priorMessages, { role: "user", content: userMessage }],
    });

    const content = response.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("");

    const answerFound = !content.toLowerCase().includes("couldn't find");

    const message: ChatMessage = {
      id: messageId(),
      role: "assistant",
      content,
      citations: answerFound ? citations : [],
      answerFound,
      createdAt: new Date().toISOString(),
    };

    return NextResponse.json({ message });
  } catch (err) {
    console.error("[chat] error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal error" },
      { status: 500 },
    );
  }
}
