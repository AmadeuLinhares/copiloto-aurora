// Funções de acesso à API usadas pelos hooks do React Query (useQuery / useMutation).
import type { ChatRequest } from "@/lib/schemas";
import type { DocMeta } from "./types";

export type FullDoc = DocMeta & { content: string };

/** Eventos NDJSON emitidos por POST /api/chat. */
export type ChatStreamEvent =
  | { type: "route"; agent: string; name: string; emoji: string; reason: string }
  | { type: "tool"; tool: string; input: Record<string, unknown>; resultCount?: number }
  | { type: "text"; delta: string }
  | { type: "sources"; sources: { id: string; title: string; area: string }[] }
  | { type: "suggestions"; suggestions: string[] }
  | { type: "error"; message: string }
  | { type: "done"; usage: { input: number; output: number; cacheRead: number } };

export const queryKeys = {
  documents: ["documents"] as const,
  document: (id: string) => ["documents", id] as const,
};

export async function fetchDocuments(): Promise<DocMeta[]> {
  const res = await fetch("/api/documents");
  if (!res.ok) throw new Error(`Falha ao carregar documentos (HTTP ${res.status})`);
  const data = await res.json();
  return data.documents ?? [];
}

export async function fetchDocument(id: string): Promise<FullDoc> {
  const res = await fetch(`/api/documents?id=${encodeURIComponent(id)}`);
  if (res.status === 404) throw new Error("Documento não encontrado.");
  if (!res.ok) throw new Error(`Falha ao carregar o documento (HTTP ${res.status})`);
  return res.json();
}

/** Lê uma resposta em streaming e entrega cada pedaço de texto ao callback. */
async function readStream(res: Response, onChunk: (text: string) => void) {
  if (!res.body) throw new Error("Resposta sem corpo");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    onChunk(decoder.decode(value, { stream: true }));
  }
}

/** Resumo de documento em streaming de texto puro. Retorna o texto completo. */
export async function streamSummary(docId: string, onChunk: (text: string) => void): Promise<string> {
  const res = await fetch("/api/summarize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ docId }),
  });
  if (!res.ok) throw new Error(`Falha ao gerar o resumo (HTTP ${res.status})`);
  let full = "";
  await readStream(res, (chunk) => {
    full += chunk;
    onChunk(chunk);
  });
  return full;
}

/** Conversa com o Copiloto: envia o histórico e entrega cada evento NDJSON ao callback. */
export async function streamChat(body: ChatRequest, onEvent: (ev: ChatStreamEvent) => void): Promise<void> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  let buffer = "";
  await readStream(res, (chunk) => {
    buffer += chunk;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) if (line.trim()) onEvent(JSON.parse(line) as ChatStreamEvent);
  });
  if (buffer.trim()) onEvent(JSON.parse(buffer) as ChatStreamEvent);
}
