// POST /api/chat — orquestra roteador → agente especialista (tool use) → sugestões.
// Responde em NDJSON (um evento JSON por linha) para o front-end renderizar em tempo real.
import Anthropic from "@anthropic-ai/sdk";
import {
  MAIN_MODEL,
  SPECIALISTS,
  buildSystemPrompt,
  buildTools,
  client,
  routeQuestion,
  suggestFollowUps,
  type ToolEvent,
} from "@/lib/agents";
import { getDocument } from "@/lib/kb";
import { ChatRequestSchema } from "@/lib/schemas";

export const maxDuration = 60;


export type ChatEvent =
  | { type: "route"; agent: string; name: string; emoji: string; reason: string }
  | { type: "tool"; tool: string; input: Record<string, unknown>; resultCount?: number }
  | { type: "text"; delta: string }
  | { type: "sources"; sources: { id: string; title: string; area: string }[] }
  | { type: "suggestions"; suggestions: string[] }
  | { type: "error"; message: string }
  | { type: "done"; usage: { input: number; output: number; cacheRead: number } };

export async function POST(req: Request) {
  const parsed = ChatRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Requisição inválida" }, { status: 400 });

  if (!process.env.ANTHROPIC_API_KEY) {
    const body = JSON.stringify({ type: "error", message: "Servidor sem ANTHROPIC_API_KEY configurada (.env.local ou variáveis da Vercel)." });
    return new Response(body + "\n", { headers: { "Content-Type": "application/x-ndjson; charset=utf-8" } });
  }

  const history = parsed.data.messages;
  const question = history[history.length - 1].content.trim();

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: ChatEvent) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      const consultedDocs = new Set<string>();
      let answer = "";
      const usage = { input: 0, output: 0, cacheRead: 0 };

      try {
        // 1) Roteamento para o especialista
        const recent = history
          .slice(-5, -1)
          .map((m) => `${m.role === "user" ? "Colaborador" : "Copiloto"}: ${m.content.slice(0, 300)}`)
          .join("\n");
        const route = await routeQuestion(question, recent);
        const specialist = SPECIALISTS[route.agent];
        send({ type: "route", agent: route.agent, name: specialist.name, emoji: specialist.emoji, reason: route.reason });

        // 2) Agente especialista com ferramentas sobre a base de conhecimento
        const tools = buildTools((e: ToolEvent) => {
          e.docIds.forEach((id) => consultedDocs.add(id));
          send({ type: "tool", tool: e.tool, input: e.input, resultCount: e.resultCount });
        });

        const runner = client.beta.messages.toolRunner({
          model: MAIN_MODEL,
          max_tokens: 16000,
          system: buildSystemPrompt(route.agent),
          tools,
          messages: history.map((m) => ({ role: m.role, content: m.content })) as Anthropic.Beta.BetaMessageParam[],
          output_config: { effort: "low" },
          cache_control: { type: "ephemeral" },
          // Se o modelo principal recusar por política de segurança, o servidor tenta um modelo de fallback.
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          max_iterations: 8,
          stream: true,
        });

        for await (const messageStream of runner) {
          for await (const event of messageStream) {
            if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
              answer += event.delta.text;
              send({ type: "text", delta: event.delta.text });
            }
          }
          const message = await messageStream.finalMessage();
          usage.input += message.usage.input_tokens;
          usage.output += message.usage.output_tokens;
          usage.cacheRead += message.usage.cache_read_input_tokens ?? 0;

          if (message.stop_reason === "refusal") {
            send({ type: "text", delta: "\n\n_Não posso ajudar com essa solicitação._" });
            break;
          }
          if (message.stop_reason === "max_tokens" && message.content.some((b) => b.type === "tool_use")) {
            throw new Error("Resposta interrompida por limite de tokens");
          }
          // Separa visualmente textos de iterações diferentes do loop de ferramentas
          if (message.stop_reason === "tool_use" && answer && !answer.endsWith("\n")) {
            answer += "\n\n";
            send({ type: "text", delta: "\n\n" });
          }
        }

        // 3) Fontes citadas (apenas documentos realmente consultados pelas ferramentas)
        const cited = [...consultedDocs].filter((id) => answer.includes(`[${id}]`));
        const sources = (cited.length ? cited : [...consultedDocs])
          .map((id) => getDocument(id))
          .filter((d): d is NonNullable<typeof d> => Boolean(d))
          .map((d) => ({ id: d.id, title: d.title, area: d.area }));
        if (sources.length) send({ type: "sources", sources });

        // 4) Recomendações de próximas perguntas
        const suggestions = await suggestFollowUps(question, answer);
        if (suggestions.length) send({ type: "suggestions", suggestions });

        send({ type: "done", usage });
      } catch (err) {
        console.error("[chat]", err);
        let message = "Ocorreu um erro ao gerar a resposta. Tente novamente.";
        if (err instanceof Anthropic.AuthenticationError) message = "Chave da API Anthropic inválida ou ausente (ANTHROPIC_API_KEY).";
        else if (err instanceof Anthropic.RateLimitError) message = "Limite de requisições atingido. Aguarde alguns segundos e tente novamente.";
        else if (err instanceof Anthropic.APIError) message = `Erro da API (${err.status}). Tente novamente.`;
        send({ type: "error", message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache, no-transform" },
  });
}
