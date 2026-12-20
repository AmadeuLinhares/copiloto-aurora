// POST /api/summarize — gera um resumo executivo de um documento da base (streaming de texto puro).
import Anthropic from "@anthropic-ai/sdk";
import { MAIN_MODEL, client } from "@/lib/agents";
import { getDocument } from "@/lib/kb";
import { SummarizeRequestSchema } from "@/lib/schemas";

export const maxDuration = 60;

export async function POST(req: Request) {
  const parsed = SummarizeRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Requisição inválida" }, { status: 400 });
  const doc = getDocument(parsed.data.docId);
  if (!doc) return Response.json({ error: "Documento não encontrado" }, { status: 404 });

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      try {
        const stream = client.beta.messages.stream({
          model: MAIN_MODEL,
          max_tokens: 8000,
          output_config: { effort: "low" },
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          system:
            "Você resume documentos corporativos internos para colaboradores, em português do Brasil. Seja fiel ao texto: não invente informações.",
          messages: [
            {
              role: "user",
              content: `<documento id="${doc.id}" titulo="${doc.title}" area="${doc.area}" atualizado="${doc.updated}">\n${doc.content}\n</documento>\n\nGere um resumo em Markdown com:\n1. **TL;DR** (2 frases)\n2. **Pontos-chave** (até 6 bullets, preservando valores, prazos e limites exatos)\n3. **O que fazer na prática** (passo a passo curto)\n4. **Atenção** (exceções ou erros comuns, se houver)`,
            },
          ],
        });
        stream.on("text", (delta) => controller.enqueue(encoder.encode(delta)));
        await stream.finalMessage();
      } catch (err) {
        console.error("[summarize]", err);
        const msg =
          err instanceof Anthropic.AuthenticationError
            ? "Chave da API Anthropic inválida ou ausente."
            : "Não foi possível gerar o resumo agora.";
        controller.enqueue(encoder.encode(`\n\n> ⚠️ ${msg}`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" } });
}
