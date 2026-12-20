@AGENTS.md

# Copiloto Aurora — contexto do projeto para assistentes de IA

Este arquivo é o "gerenciamento de contexto" do projeto: é carregado automaticamente pelo Claude Code
em toda sessão, para que a IA que ajuda no desenvolvimento conheça as decisões e convenções sem
precisar redescobri-las.

## O que é
Copiloto corporativo com IA (projeto acadêmico). Colaboradores da empresa fictícia **Aurora Tech**
fazem perguntas em linguagem natural; um agente Claude busca na base de conhecimento e responde
citando fontes.

## Stack
- Next.js 16 (App Router, `src/`), React 19, Tailwind 4, TypeScript.
- TanStack React Query (`src/components/api.ts` + `ChatLoader.tsx` com o `QueryClientProvider`), React Hook Form + `zodResolver`.
- Zod: esquemas compartilhados em `src/lib/schemas.ts` (formulários e rotas da API usam os mesmos).
- `@anthropic-ai/sdk` — Claude Opus 5.5 (`claude-opus-5-5`) como agente principal; Claude Haiku 5.5
  (`claude-haiku-5-5`) para roteamento e sugestões.
- `@modelcontextprotocol/sdk` — servidor MCP da base (`mcp/server.ts`).

## Arquitetura (fluxo de uma pergunta)
1. `src/app/api/chat/route.ts` recebe o histórico e responde em NDJSON (eventos `route`, `tool`, `text`, `sources`, `suggestions`, `done`, `error`).
2. `routeQuestion` (Haiku, saída estruturada Zod) escolhe o especialista: rh | ti | financeiro | compliance | geral.
3. O especialista roda no **tool runner** do SDK com 3 ferramentas (`search_knowledge_base`, `read_document`, `list_documents`), definidas em `src/lib/agents.ts`.
4. A busca é BM25 local (`src/lib/kb.ts`) sobre trechos por seção `##` dos documentos.
5. `suggestFollowUps` (Haiku) gera 3 próximas perguntas.

## Base de conhecimento
- Fonte: `knowledge/*.md` com frontmatter (`id`, `title`, `area`, `owner`, `updated`, `tags`).
- `scripts/build-kb.mjs` gera `src/generated/kb.json` (roda em `predev`/`prebuild`; não versionar).
- `area` ∈ RH, TI, Financeiro, Operações, Jurídico, Geral. Cada seção `##` deve fazer sentido isolada (vira um trecho de busca).

## Convenções
- Textos de UI e prompts em português do Brasil.
- Nunca deixar o modelo inventar políticas: o system prompt exige busca + citação `[doc-id]`.
- Erros da API tratados com as classes tipadas do SDK (`Anthropic.AuthenticationError` etc.).
- Não usar `runtime = 'edge'` (depreciado no Next 16). Rotas de IA têm `maxDuration = 60`.

## Comandos
- `npm run dev` — desenvolvimento (precisa de `ANTHROPIC_API_KEY` em `.env.local`).
- `npm run eval` — avaliação offline da busca (hit@k), não consome API.
- `npm run mcp` — servidor MCP via stdio.
- `npm run build && npm run lint` — antes de qualquer commit.
