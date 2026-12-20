# Evidências do uso de IA no desenvolvimento

Registro de como a IA participou da construção do Copiloto Aurora. Complete com prints da sessão do
Claude Code (pasta `docs/screenshots/`) para a entrega.

## Ferramenta principal
**Claude Code** (CLI) com o modelo **Claude Opus 5.5**, operando como agente de programação no terminal:
lê arquivos, executa comandos, escreve código e itera sobre erros, com aprovação e revisão do desenvolvedor.

## Linha do tempo da sessão

| # | Etapa | O que a IA fez | Evidência |
|---|---|---|---|
| 1 | Requisitos | Leu o enunciado e fez 3 perguntas de decisão (LLM, stack/deploy, base de conhecimento), cada uma com opção recomendada | print das perguntas |
| 2 | Pesquisa | Carregou a skill `claude-api` (modelos atuais, tool runner, saídas estruturadas) e leu a documentação embarcada do Next.js 16 (route handlers, `maxDuration`, depreciação do edge runtime) | log da sessão |
| 3 | Scaffold | `create-next-app` + dependências (`@anthropic-ai/sdk`, `@modelcontextprotocol/sdk`, `zod`, `react-markdown`) | `package.json` |
| 4 | Paralelismo | Disparou um **subagente** para escrever os 13 documentos da empresa fictícia com especificação detalhada, enquanto escrevia o código | `knowledge/` |
| 5 | Busca | Implementou o indexador (`scripts/build-kb.mjs`) e o BM25 com normalização para português (`src/lib/kb.ts`) | código |
| 6 | Agentes | Roteador com saída estruturada, 5 especialistas, 3 ferramentas, sugestões (`src/lib/agents.ts`) | código |
| 7 | API | Orquestração com streaming NDJSON, fontes, tratamento de erros tipado (`src/app/api/chat/route.ts`) | código |
| 8 | Interface | Chat, histórico, painel de documentos, resumo com IA, citações clicáveis (`src/components/`) | prints da app |
| 9 | MCP | Servidor MCP com 3 ferramentas e 13 recursos; testado com handshake JSON-RPC real | saída do teste |
| 10 | Depuração | Corrigiu erros de lint (React hooks), top-level await no MCP e um problema de encoding Unicode em regex | log da sessão |
| 11 | Avaliação | Criou 34 perguntas de teste e métricas: **hit@1 91,2%, hit@3 100%, MRR 0,951** | `npm run eval` |
| 12 | Bibliotecas | A pedido do desenvolvedor, adicionou React Query (cache e mutações), React Hook Form e esquemas Zod compartilhados entre front-end e API | `src/lib/schemas.ts`, `src/components/api.ts` |
| 13 | Docs | README, parte teórica, este arquivo e o roteiro do pitch | `docs/` |

## Exemplos de prompts / instruções usados

**Prompt inicial do desenvolvedor (resumo):**
> "Claude, temos que fazer esse projeto: Construindo um Copiloto Corporativo com IA [...]" + enunciado completo.

**Briefing do subagente da base de conhecimento (trecho):**
> "Write a fictional corporate knowledge base (in Brazilian Portuguese) [...] Each file MUST start with YAML
> frontmatter [...] Use `##` section headings (the app chunks documents by heading), so each section must make
> sense standalone [...] Keep facts consistent across docs (same system names, same SLAs, same values)."

**Prompt de sistema do produto (trecho, `src/lib/agents.ts`):**
> "Antes de responder qualquer dúvida sobre políticas, processos, valores, prazos ou sistemas, use
> search_knowledge_base [...] Nunca invente políticas, valores, prazos, nomes de sistemas ou e-mails.
> Cite as fontes inline usando o id do documento entre colchetes, ex.: [rh-ferias]."

## Técnicas de engenharia de prompt aplicadas no produto
- **Papel + regras + formato** separados no prompt de sistema; persona específica por especialista.
- **Grounding obrigatório:** buscar antes de responder; dizer "não encontrei" quando não houver base.
- **Citações verificáveis** no formato `[doc-id]`, cruzadas com os documentos realmente consultados.
- **Saídas estruturadas** (JSON Schema via Zod) para o roteador e as sugestões, sem parsing frágil de texto.
- **Delimitação por tags** (`<trecho>`, `<documento>`) nos resultados das ferramentas.
- **Controle de tamanho** (≤ ~250 palavras) e de esforço de raciocínio (`effort: low`) para respostas rápidas.

## Gerenciamento de contexto
- `CLAUDE.md`: arquitetura, convenções e comandos, carregados automaticamente em cada sessão do Claude Code.
- `AGENTS.md` (gerado pelo Next.js 16): alerta a IA de que a versão do framework mudou e aponta a documentação local.
- `.mcp.json`: dá à IA de desenvolvimento acesso à base de conhecimento via MCP.

## O que foi decisão humana
- Escolha do provedor (Claude), da stack (Next.js + Vercel) e do tipo de base (empresa fictícia).
- Revisão do conteúdo gerado, dos textos e do resultado final; publicação e gravação do vídeo.
