// GET /api/documents — catálogo da base de conhecimento (metadados) para a interface.
// GET /api/documents?id=<doc-id> — documento completo.
import { getDocument, kbStats, listDocuments } from "@/lib/kb";

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (id) {
    const doc = getDocument(id);
    return doc ? Response.json(doc) : Response.json({ error: "Documento não encontrado" }, { status: 404 });
  }
  return Response.json({ stats: kbStats(), documents: listDocuments() });
}
