// Servidor MCP (Model Context Protocol) da base de conhecimento da Aurora Tech.
// Expõe a MESMA busca usada pelo Copiloto web para qualquer cliente MCP
// (Claude Code, Claude Desktop, IDEs). Transporte: stdio.
//
//   npm run mcp            # inicia o servidor
//   claude mcp add aurora-kb -- npm --prefix <caminho>/copiloto run -s mcp
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { AREAS, getDocument, listDocuments, searchKnowledgeBase } from "../src/lib/kb";

const server = new McpServer({ name: "aurora-knowledge-base", version: "1.0.0" });

server.registerTool(
  "search_knowledge_base",
  {
    title: "Buscar na base de conhecimento",
    description: "Busca trechos relevantes nos documentos internos da Aurora Tech (RH, TI, Financeiro, Operações, Jurídico).",
    inputSchema: { query: z.string(), area: z.enum(AREAS).optional() },
    annotations: { readOnlyHint: true },
  },
  async ({ query, area }) => {
    const hits = searchKnowledgeBase(query, { area, limit: 5 });
    const text = hits.length
      ? hits.map((h) => `### ${h.docTitle} › ${h.heading} [${h.docId}] (score ${h.score})\n${h.text}`).join("\n\n---\n\n")
      : "Nenhum resultado.";
    return { content: [{ type: "text", text }] };
  },
);

server.registerTool(
  "read_document",
  {
    title: "Ler documento",
    description: "Retorna o conteúdo completo de um documento pelo id (ex.: rh-ferias).",
    inputSchema: { doc_id: z.string() },
    annotations: { readOnlyHint: true },
  },
  async ({ doc_id }) => {
    const doc = getDocument(doc_id);
    return {
      content: [{ type: "text", text: doc ? `# ${doc.title}\n\n${doc.content}` : `Documento '${doc_id}' não encontrado.` }],
      isError: !doc,
    };
  },
);

server.registerTool(
  "list_documents",
  {
    title: "Listar documentos",
    description: "Lista os documentos da base (id, título, área, atualização).",
    inputSchema: { area: z.enum(AREAS).optional() },
    annotations: { readOnlyHint: true },
  },
  async ({ area }) => ({ content: [{ type: "text", text: JSON.stringify(listDocuments(area), null, 2) }] }),
);

// Cada documento também é exposto como recurso MCP: aurora://docs/<id>
for (const meta of listDocuments()) {
  server.registerResource(
    meta.id,
    `aurora://docs/${meta.id}`,
    { title: meta.title, description: `${meta.area} · atualizado em ${meta.updated}`, mimeType: "text/markdown" },
    async (uri) => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: getDocument(meta.id)?.content ?? "" }] }),
  );
}

server
  .connect(new StdioServerTransport())
  .then(() => console.error("[mcp] aurora-knowledge-base pronto (stdio)"));
