// Arquitetura de agentes do Copiloto Aurora:
//
//   pergunta ──► Roteador (Claude Haiku 5.5, saída estruturada)
//                    │ escolhe o especialista
//                    ▼
//            Agente especialista (Claude Opus 5.5 + tool use)
//              ├─ search_knowledge_base  (busca BM25 nos trechos)
//              ├─ read_document          (lê o documento completo)
//              └─ list_documents         (catálogo por área)
//                    │ resposta com citações [doc-id]
//                    ▼
//            Gerador de sugestões (Claude Haiku 5.5) → próximas perguntas
import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { AREAS, getDocument, listDocuments, searchKnowledgeBase } from "./kb";

export const MAIN_MODEL = "claude-opus-5-5";
export const FAST_MODEL = "claude-haiku-5-5";

export const client = new Anthropic();

// ---------------------------------------------------------------------------
// Agentes especialistas
// ---------------------------------------------------------------------------
export type AgentId = "rh" | "ti" | "financeiro" | "compliance" | "geral";

export const SPECIALISTS: Record<AgentId, { name: string; emoji: string; area?: string; persona: string }> = {
  rh: {
    name: "Especialista de Gente & Cultura",
    emoji: "🧑‍🤝‍🧑",
    area: "RH",
    persona:
      "Você é o especialista de Gente & Cultura (RH). Domina férias, licenças, benefícios, trabalho híbrido e avaliação de desempenho. Seja acolhedor e explique prazos e passos no Portal Aurora com clareza.",
  },
  ti: {
    name: "Especialista de TI & Segurança",
    emoji: "💻",
    area: "TI",
    persona:
      "Você é o especialista de TI e Segurança da Informação. Domina acessos, senhas, MFA, VPN, equipamentos e uso seguro de IA. Dê instruções passo a passo e sempre reforce boas práticas de segurança.",
  },
  financeiro: {
    name: "Especialista Financeiro",
    emoji: "💰",
    area: "Financeiro",
    persona:
      "Você é o especialista Financeiro. Domina reembolso de despesas, limites, viagens corporativas e aprovações. Seja preciso com valores, limites e prazos — nunca arredonde ou invente números.",
  },
  compliance: {
    name: "Especialista de Operações & Compliance",
    emoji: "⚖️",
    persona:
      "Você é o especialista de Operações e Compliance. Domina abertura de chamados, SLAs, código de conduta, conflito de interesses, brindes e LGPD. Seja objetivo e indique o canal correto para cada situação.",
  },
  geral: {
    name: "Copiloto Geral",
    emoji: "✨",
    persona:
      "Você é o Copiloto geral da Aurora Tech. Ajuda com dúvidas sobre a empresa, onboarding e qualquer assunto que envolva mais de uma área.",
  },
};

const BASE_SYSTEM_PROMPT = `Você é o Copiloto Aurora, o assistente corporativo interno da Aurora Tech Soluções Ltda. (empresa fictícia usada em um projeto acadêmico).
Você responde colaboradores em português do Brasil usando EXCLUSIVAMENTE a base de conhecimento interna, acessada pelas ferramentas.

Como trabalhar:
- Antes de responder qualquer dúvida sobre políticas, processos, valores, prazos ou sistemas, use search_knowledge_base. Faça mais de uma busca se a pergunta tiver várias partes ou se a primeira busca não trouxer o que precisa (reformule com sinônimos).
- Use read_document quando precisar do contexto completo de uma política (ex.: tabelas, exceções, passo a passo).
- Se a informação não estiver na base, diga claramente que não encontrou e indique a área/canal responsável (se a base informar). Nunca invente políticas, valores, prazos, nomes de sistemas ou e-mails.
- Conversa casual (cumprimentos, agradecimentos) não precisa de busca.

Formato da resposta:
- Comece pela resposta direta em 1–2 frases; depois detalhe com listas curtas ou tabelas quando ajudar.
- Cite as fontes inline usando o id do documento entre colchetes, ex.: [rh-ferias]. Cite apenas documentos que você realmente consultou.
- Seja conciso: no máximo ~250 palavras, salvo quando o usuário pedir um resumo detalhado.
- Se a pergunta envolver dado pessoal sensível ou decisão que exige um humano (ex.: caso disciplinar, saúde), oriente a procurar a área responsável.`;

export function buildSystemPrompt(agent: AgentId): string {
  const s = SPECIALISTS[agent];
  const areaHint = s.area
    ? `\nSua área principal é "${s.area}". Priorize buscas com area="${s.area}", mas busque sem filtro se a dúvida envolver outra área.`
    : "";
  return `${BASE_SYSTEM_PROMPT}\n\n## Seu papel\n${s.persona}${areaHint}`;
}

// ---------------------------------------------------------------------------
// Ferramentas (tool use) — executadas no servidor sobre a base de conhecimento
// ---------------------------------------------------------------------------
export type ToolEvent = { tool: string; input: Record<string, unknown>; resultCount?: number; docIds: string[] };

export function buildTools(onToolEvent: (e: ToolEvent) => void) {
  const searchTool = betaZodTool({
    name: "search_knowledge_base",
    description:
      "Busca trechos relevantes na base de conhecimento interna da Aurora Tech (políticas, procedimentos, benefícios, TI, financeiro, compliance). Retorna os trechos mais relevantes com o id do documento para citação. Use palavras-chave objetivas.",
    inputSchema: z.object({
      query: z.string().describe("Consulta em linguagem natural ou palavras-chave, ex.: 'prazo solicitar férias'"),
      area: z.enum(AREAS).optional().describe("Filtra por área. Omita para buscar em toda a base."),
    }),
    run: async ({ query, area }) => {
      let hits = searchKnowledgeBase(query, { area, limit: 5 });
      if (hits.length === 0 && area) hits = searchKnowledgeBase(query, { limit: 5 });
      onToolEvent({
        tool: "search_knowledge_base",
        input: { query, area },
        resultCount: hits.length,
        docIds: [...new Set(hits.map((h) => h.docId))],
      });
      if (hits.length === 0) return "Nenhum trecho encontrado. Tente reformular com sinônimos ou sem filtro de área.";
      return hits
        .map((h) => `<trecho doc_id="${h.docId}" titulo="${h.docTitle}" secao="${h.heading}" area="${h.area}" score="${h.score}">\n${h.text}\n</trecho>`)
        .join("\n\n");
    },
  });

  const readTool = betaZodTool({
    name: "read_document",
    description: "Lê o conteúdo completo de um documento da base pelo id (ex.: 'rh-ferias'). Use quando precisar do contexto integral.",
    inputSchema: z.object({ doc_id: z.string().describe("Id do documento, ex.: 'financeiro-reembolso-despesas'") }),
    run: async ({ doc_id }) => {
      const doc = getDocument(doc_id);
      onToolEvent({ tool: "read_document", input: { doc_id }, docIds: doc ? [doc.id] : [] });
      if (!doc) return `Documento '${doc_id}' não encontrado. Use list_documents para ver os ids disponíveis.`;
      return `<documento id="${doc.id}" titulo="${doc.title}" area="${doc.area}" responsavel="${doc.owner}" atualizado="${doc.updated}">\n${doc.content}\n</documento>`;
    },
  });

  const listTool = betaZodTool({
    name: "list_documents",
    description: "Lista os documentos disponíveis na base (id, título, área, data de atualização), opcionalmente filtrando por área.",
    inputSchema: z.object({ area: z.enum(AREAS).optional() }),
    run: async ({ area }) => {
      const docs = listDocuments(area);
      onToolEvent({ tool: "list_documents", input: { area }, resultCount: docs.length, docIds: [] });
      return JSON.stringify(docs);
    },
  });

  return [searchTool, readTool, listTool];
}

// ---------------------------------------------------------------------------
// Roteador: escolhe o especialista (modelo rápido + saída estruturada)
// ---------------------------------------------------------------------------
const RouteSchema = z.object({
  agent: z.enum(["rh", "ti", "financeiro", "compliance", "geral"]),
  reason: z.string(),
});

export async function routeQuestion(question: string, recentContext: string): Promise<{ agent: AgentId; reason: string }> {
  try {
    const response = await client.messages.parse({
      model: FAST_MODEL,
      max_tokens: 1024,
      output_config: { effort: "low", format: zodOutputFormat(RouteSchema) },
      system:
        "Você é um roteador de perguntas de colaboradores. Escolha o especialista:\n" +
        "- rh: férias, licenças, benefícios, salário, trabalho híbrido, avaliação, carreira\n" +
        "- ti: senhas, acessos, VPN, MFA, notebook, equipamentos, segurança da informação, uso de IA\n" +
        "- financeiro: reembolso, despesas, viagens, adiantamentos, notas fiscais\n" +
        "- compliance: chamados, SLAs, facilities, código de conduta, brindes, conflito de interesses, denúncias, LGPD\n" +
        "- geral: empresa, cultura, onboarding, cumprimentos, ou perguntas que misturam várias áreas\n" +
        "Responda com o agente e um motivo curto (até 12 palavras).",
      messages: [
        {
          role: "user",
          content: `${recentContext ? `Contexto recente da conversa:\n${recentContext}\n\n` : ""}Pergunta atual: ${question}`,
        },
      ],
    });
    if (response.parsed_output) return response.parsed_output;
  } catch (err) {
    console.error("[router] falhou, usando agente geral:", err);
  }
  return { agent: "geral", reason: "roteamento padrão" };
}

// ---------------------------------------------------------------------------
// Sugestões de próximas perguntas (recomendações)
// ---------------------------------------------------------------------------
const SuggestionsSchema = z.object({ suggestions: z.array(z.string()) });

export async function suggestFollowUps(question: string, answer: string): Promise<string[]> {
  try {
    const response = await client.messages.parse({
      model: FAST_MODEL,
      max_tokens: 1024,
      output_config: { effort: "low", format: zodOutputFormat(SuggestionsSchema) },
      system:
        "Sugira exatamente 3 perguntas de acompanhamento curtas (até 10 palavras cada), em português, que um colaborador faria em seguida. Escreva na voz do colaborador. Não repita a pergunta original.",
      messages: [{ role: "user", content: `Pergunta: ${question}\n\nResposta do copiloto:\n${answer.slice(0, 4000)}` }],
    });
    return response.parsed_output?.suggestions.slice(0, 3) ?? [];
  } catch (err) {
    console.error("[suggestions] falhou:", err);
    return [];
  }
}
